import {
  newsSitemap,
  storiesFromPayload,
  ukrainianRss,
} from "../scripts/news-feeds.mjs";
import { correctPower } from "./outage-overlay.js";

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

const STATIC_CACHE = "public, max-age=2592000";
const MEDIA_CACHE = "public, max-age=31536000, immutable";
const FEED_CACHE = "public, max-age=60, s-maxage=60";
const HTML_CACHE = "public, max-age=0, must-revalidate";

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

function withHeaders(response, values) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(values)) headers.set(key, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function withPowerCache(response) {
  return withHeaders(response, {
    "cache-control": response.ok ? FEED_CACHE : "no-store",
  });
}

function withFeedCache(response, path) {
  if (powerFeedPath(path)) return withPowerCache(response);
  if (!response.ok) return response;
  return withHeaders(response, { "cache-control": FEED_CACHE });
}

function cacheControlFor(path, response) {
  const type = response.headers.get("content-type") || "";
  if (feedPath(path) || path.startsWith("/data/"))
    return response.ok ? FEED_CACHE : "no-store";
  if (path.startsWith("/media/")) return MEDIA_CACHE;
  if (type.includes("text/html") || spaPath(path) || path === "/" || path.endsWith(".html"))
    return HTML_CACHE;
  if (
    /\.(?:css|js|mjs|woff2?|ttf|otf|webp|png|jpe?g|gif|svg|ico|avif)$/i.test(path)
  )
    return STATIC_CACHE;
  return STATIC_CACHE;
}

function withAssetCache(response, path) {
  if (response.status === 404) return response;
  return withHeaders(response, {
    "cache-control": cacheControlFor(path, response),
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
    const served =
      feedPath(url.pathname) || powerFeedPath(url.pathname)
        ? withFeedCache(live, url.pathname)
        : live;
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
    return feedPath(url.pathname) || powerFeedPath(url.pathname)
      ? withFeedCache(cached, url.pathname)
      : cached;
  }
}

async function staticFallback(req, env, path) {
  if (!STATIC_FALLBACK.has(path) || !env.ASSETS) return null;
  const fallback = await env.ASSETS.fetch(req);
  if (fallback.ok) return withFeedCache(fallback, path);
  return null;
}

// Correcting the schedules reads about 20 files, so the result is kept for 5 minutes.
async function correctedPower(req, env, ctx) {
  const key = new Request(new URL("/data/power.json?corrected=1", req.url));
  const kept = await matchCache(key);
  if (kept) return withPowerCache(kept);
  const live = await fromFeed(req, env, ctx, 60);
  if (!live?.ok || req.method !== "GET") return live;
  const text = await live.text();
  let body = text;
  try {
    body = JSON.stringify(await correctPower(JSON.parse(text)));
  } catch {}
  const headers = {
    "content-type": "application/json",
    "cache-control": "public, max-age=300",
  };
  await putCache(key, new Response(body, { headers }), ctx);
  return withPowerCache(new Response(body, { headers }));
}

function xmlResponse(body, type) {
  return new Response(body, {
    headers: {
      "content-type": type,
      "cache-control": FEED_CACHE,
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

function escapeHtml(value) {
  return String(value || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function storyList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.stories)) return payload.stories;
  return [];
}

function isDaily(story) {
  return (
    /^ukraine-daily-/.test(story.id || "") ||
    /^Ukraine news review\b/i.test(story.translations?.en?.title || "")
  );
}

function isGraphic(story) {
  return (
    story?.photoCredit?.kind === "editorial-graphic" ||
    /editorial graphic/i.test(story?.imageCredit?.name || "")
  );
}

function hasPhoto(story) {
  return !isGraphic(story) && /^(https?:|media\/)/.test(story.image || "");
}

function pickLead(stories) {
  const latest = stories
    .filter(
      (story) =>
        story &&
        typeof story.id === "string" &&
        !isDaily(story) &&
        story.translations?.en?.title,
    )
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  return (
    latest.find((story) => story.slot === "hero") ||
    latest.find(
      (story) =>
        story.desk !== "Sport" &&
        story.topic !== "Sport" &&
        hasPhoto(story),
    ) ||
    latest[0] ||
    null
  );
}

function imageHref(story) {
  if (isGraphic(story)) return "";
  const image = String(story?.image || "");
  if (/^https:\/\//.test(image)) return image;
  if (image.startsWith("media/")) return "/" + image;
  if (image.startsWith("/media/")) return image;
  return "";
}

function lcpStory(path, stories) {
  const article = path.match(/^\/article\/([a-z0-9-]+)\/?$/);
  if (article) {
    const id = article[1];
    return (
      stories.find((story) => story.id === id || String(story.legacyId) === id) ||
      null
    );
  }
  if ((path.replace(/\/+$/, "") || "/") === "/") return pickLead(stories);
  return null;
}

async function loadStories(req, env, ctx) {
  const feedReq = new Request(new URL("/data/stories.json", req.url));
  const live = await fromFeed(feedReq, env, ctx, 60);
  const response =
    live?.ok ? live : await staticFallback(feedReq, env, "/data/stories.json");
  if (!response?.ok) return [];
  try {
    return storyList(await response.json());
  } catch {
    return [];
  }
}

function heroMarkup(story) {
  const src = imageHref(story).replace(/^\//, "");
  const title = escapeHtml(story.translations?.en?.title || "");
  const deck = escapeHtml(story.translations?.en?.deck || "");
  const topic = escapeHtml(story.translations?.en?.topic || story.topic || "");
  const kind = escapeHtml(story.kind === "Report" ? "News" : story.kind || "News");
  const alt = escapeHtml(story.translations?.en?.alt || story.alt || title);
  const width = Number(story.width) || 960;
  const height = Number(story.height) || 540;
  return (
    '<div class="lead"><a class="feature" href="/article/' +
    encodeURIComponent(story.id) +
    '"><img decoding="async" fetchpriority="high" width="' +
    width +
    '" height="' +
    height +
    '" sizes="(max-width:760px) 92vw, 800px" alt="' +
    alt +
    '" src="' +
    escapeHtml(src) +
    '"><div><span class="tag">' +
    topic +
    " · " +
    kind +
    "</span><h1>" +
    title +
    "</h1><p>" +
    deck +
    "</p></div></a></div>"
  );
}

async function enhanceHtml(req, env, ctx, response, path, storiesPromise) {
  if (req.method !== "GET" || !response.ok) return response;
  const type = response.headers.get("content-type") || "";
  if (type && !type.includes("text/html")) return response;
  const html = await response.text();
  if (!/<html[\s>]/i.test(html)) {
    return new Response(html, {
      status: response.status,
      statusText: response.statusText,
      headers: response.headers,
    });
  }
  const stories = await (storiesPromise || loadStories(req, env, ctx));
  const story = lcpStory(path, stories);
  const href = imageHref(story);
  let next = html;
  if (href && !next.includes('rel="preload" as="image"')) {
    const preload =
      '<link rel="preload" as="image" href="' +
      escapeHtml(href) +
      '" fetchpriority="high">';
    next = next.includes("</title>")
      ? next.replace("</title>", "</title>" + preload)
      : preload + next;
  }
  if (
    (path.replace(/\/+$/, "") || "/") === "/" &&
    story &&
    href &&
    /<main[^>]*tabindex="-1"[^>]*>[\s\S]*<\/main>/.test(next)
  ) {
    next = next.replace(
      /<main[^>]*tabindex="-1"[^>]*>[\s\S]*<\/main>/,
      '<main id="main" tabindex="-1">' + heroMarkup(story) + "</main>",
    );
  }
  return new Response(next, {
    status: 200,
    headers: response.headers,
  });
}

async function serveHtml(req, env, ctx, response, path, storiesPromise) {
  const enhanced = await enhanceHtml(
    req,
    env,
    ctx,
    response,
    path,
    storiesPromise,
  );
  return withAssetCache(enhanced, path);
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
      const live = powerFeedPath(path)
        ? await correctedPower(req, env, ctx)
        : await fromFeed(req, env, ctx, 60);
      if (live?.ok) return live;
      const fallback = await staticFallback(req, env, path);
      if (fallback) return fallback;
      if (live) return live;
      return feedUnavailable();
    }
    if (path.startsWith("/media/")) {
      const asset = await env.ASSETS.fetch(req);
      if (asset.status !== 404) return withAssetCache(asset, path);
      const live = await fromFeed(req, env, ctx, 86400);
      if (live?.ok) return withAssetCache(live, path);
      if (live) return live;
      return asset;
    }
    const wantsHtml =
      req.method === "GET" &&
      (path === "/" ||
        path.endsWith(".html") ||
        spaPath(path) ||
        !path.includes("."));
    const storiesPromise = wantsHtml ? loadStories(req, env, ctx) : null;
    const asset = await env.ASSETS.fetch(req);
    if (asset.status !== 404) {
      const type = asset.headers.get("content-type") || "";
      if (type.includes("text/html") || path === "/" || path.endsWith(".html"))
        return serveHtml(req, env, ctx, asset, path, storiesPromise);
      return withAssetCache(asset, path);
    }
    if (req.method !== "GET" && req.method !== "HEAD")
      return new Response("Method not allowed", { status: 405 });
    if (spaPath(path)) {
      const page = await env.ASSETS.fetch(new Request(new URL("/index.html", url)));
      if (page.ok)
        return serveHtml(
          req,
          env,
          ctx,
          new Response(page.body, {
            status: 200,
            headers: page.headers,
          }),
          path,
          storiesPromise,
        );
    }
    if (path.includes(".")) return asset;
    return notFound();
  },
};
