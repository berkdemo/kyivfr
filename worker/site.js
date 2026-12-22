import {
  newsSitemap,
  storiesFromPayload,
  ukrainianRss,
} from "../scripts/news-feeds.mjs";

const SPA = new Set([
  "",
  "latest",
  "search",
  "archive",
  "saved",
  "about",
  "radar",
  "radar.html",
  "editorial-standards",
  "corrections",
  "contact",
  "privacy",
  "terms",
  "sitemap",
  "ukraine",
  "power",
]);

const FEED_EXACT = new Set([
  "/data/stories.json",
  "/data/briefs-status.json",
  "/data/sport.json",
  "/data/story.json",
  "/data/losses.json",
  "/data/ukraine-pulse.json",
  "/data/power-outages.json",
  "/data/power.json",
  "/rss.xml",
]);

const STATIC_FALLBACK = new Set([
  "/data/stories.json",
  "/data/losses.json",
  "/data/ukraine-pulse.json",
  "/rss.xml",
  "/uk/rss.xml",
  "/news-sitemap.xml",
]);

const NEWS_FEEDS = {
  "/uk/rss.xml": {
    type: "application/rss+xml;charset=utf-8",
    render: (stories) => ukrainianRss(stories),
  },
  "/news-sitemap.xml": {
    type: "application/xml;charset=utf-8",
    render: (stories) => newsSitemap(stories, { allowStaleFallback: false }),
  },
};

function feedPath(path) {
  return (
    FEED_EXACT.has(path) ||
    path === "/api/power" ||
    path.startsWith("/data/power-outages/")
  );
}

function feedOriginPath(path) {
  return path === "/api/power" ? "/data/power.json" : path;
}

function powerFeedPath(path) {
  return path === "/data/power.json" || path === "/api/power";
}

function withPowerCache(response) {
  const headers = new Headers(response.headers);
  headers.set(
    "cache-control",
    response.ok ? "public, max-age=60, s-maxage=60" : "no-store",
  );
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function gonePath(path) {
  return (
    path.startsWith("/article/ukraine-daily-") || path.startsWith("/editions/")
  );
}

function spaPath(path) {
  const clean = path.replace(/\/+$/, "") || "/";
  if (clean === "/") return true;
  const [first, second] = clean.slice(1).split("/");
  if (SPA.has(first) && (!second || first === "ukraine" || first === "section"))
    return true;
  if (first === "section" && second) return true;
  if (first === "article" && second) return true;
  return false;
}

function notFound() {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found | The Kyiv Frontline</title><body style="font:18px/1.5 Georgia,serif;max-width:40rem;margin:12vh auto;padding:0 1.2rem;color:#101c30"><p style="font:700 14px/1 Arial;letter-spacing:.08em;text-transform:uppercase;color:#b51435">404</p><h1>Page not found</h1><p>This address is not a page on The Kyiv Frontline.</p><p><a href="/">Home</a> · <a href="/latest">Latest news</a> · <a href="/archive">Archive</a></p></body></html>`,
    {
      status: 404,
      headers: {
        "content-type": "text/html;charset=utf-8",
        "cache-control": "no-store",
      },
    },
  );
}

function feedUnavailable() {
  return Response.json(
    { ok: false, error: "feed unavailable" },
    { status: 503, headers: { "cache-control": "no-store" } },
  );
}

function edgeCache() {
  try {
    return caches.default;
  } catch {
    return null;
  }
}

async function matchCache(key) {
  const cache = edgeCache();
  if (!cache) return null;
  try {
    return (await cache.match(key)) || null;
  } catch {
    return null;
  }
}

async function putCache(key, response, ctx) {
  const cache = edgeCache();
  if (!cache || !response?.ok) return;
  const copy = response.clone();
  const job = cache.put(key, copy).catch(() => {});
  if (ctx?.waitUntil) ctx.waitUntil(job);
  else await job;
}

async function fromFeed(req, env, ctx, cacheTtl) {
  const origin = String(env.FEED_ORIGIN || "").replace(/\/+$/, "");
  if (!origin) return null;
  const url = new URL(req.url);
  const originPath = feedOriginPath(url.pathname);
  const target =
    origin + originPath + (originPath === url.pathname ? url.search : "");
  const cacheKey = new Request(target, { method: "GET" });
  try {
    const live = await fetch(target, {
      method: req.method === "HEAD" ? "HEAD" : "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(8000),
      cf: { cacheTtl, cacheEverything: true },
    });
    const served = powerFeedPath(url.pathname) ? withPowerCache(live) : live;
    if (served.ok) {
      if (req.method === "GET") await putCache(cacheKey, served, ctx);
      return served;
    }
    const cached = await matchCache(cacheKey);
    if (cached) return cached;
    return served;
  } catch {
    const cached = await matchCache(cacheKey);
    if (!cached) return null;
    return powerFeedPath(url.pathname) ? withPowerCache(cached) : cached;
  }
}

async function staticFallback(req, env, path) {
  if (!STATIC_FALLBACK.has(path) || !env.ASSETS) return null;
  const fallback = await env.ASSETS.fetch(req);
  if (fallback.ok) return fallback;
  return null;
}

function xmlResponse(body, type) {
  return new Response(body, {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=60",
    },
  });
}

async function liveStories(req, env, ctx) {
  const storiesReq = new Request(new URL("/data/stories.json", req.url), {
    method: "GET",
  });
  const live = await fromFeed(storiesReq, env, ctx, 60);
  if (!live?.ok) return null;
  try {
    const stories = storiesFromPayload(await live.json());
    return stories.length ? stories : null;
  } catch {
    return null;
  }
}

async function liveNewsFeed(req, env, ctx, path) {
  const feed = NEWS_FEEDS[path];
  if (!feed) return null;
  const stories = await liveStories(req, env, ctx);
  if (!stories) return null;
  return xmlResponse(feed.render(stories), feed.type);
}

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (gonePath(path)) return notFound();
    if (NEWS_FEEDS[path]) {
      if (req.method !== "GET" && req.method !== "HEAD")
        return new Response("Method not allowed", { status: 405 });
      const live = await liveNewsFeed(req, env, ctx, path);
      if (live) return live;
      const fallback = await staticFallback(req, env, path);
      if (fallback) return fallback;
      return feedUnavailable();
    }
    if (feedPath(path)) {
      const live = await fromFeed(req, env, ctx, 60);
      if (live?.ok) return live;
      const fallback = await staticFallback(req, env, path);
      if (fallback) return fallback;
      if (live) return live;
      return feedUnavailable();
    }
    if (path.startsWith("/media/")) {
      const asset = await env.ASSETS.fetch(req);
      if (asset.status !== 404) return asset;
      const live = await fromFeed(req, env, ctx, 86400);
      if (live?.ok) return live;
      if (live) return live;
      return asset;
    }
    const asset = await env.ASSETS.fetch(req);
    if (asset.status !== 404) return asset;
    if (req.method !== "GET" && req.method !== "HEAD")
      return new Response("Method not allowed", { status: 405 });
    if (spaPath(path)) {
      const page = await env.ASSETS.fetch(new Request(new URL("/index.html", url)));
      if (page.ok)
        return new Response(page.body, {
          status: 200,
          headers: page.headers,
        });
    }
    if (path.includes(".")) return asset;
    return notFound();
  },
};
