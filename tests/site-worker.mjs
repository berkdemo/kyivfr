import assert from "node:assert/strict";
import worker from "../worker/site.js";

const ORIGIN = "http://ec2-18-196-80-3.eu-central-1.compute.amazonaws.com";

const assets = {
  async fetch(req) {
    const path = new URL(
      typeof req === "string" ? req : req.url || String(req),
      "https://thekyivfrontline.com",
    ).pathname;
    if (path === "/" || path === "/index.html" || path === "/latest")
      return new Response(
        '<html><head><title>The Kyiv Frontline</title></head><body><main tabindex="-1"></main></body></html>',
        {
          headers: { "content-type": "text/html" },
        },
      );
    if (path === "/data/losses.json")
      return Response.json({ date: "2026-12-18", totals: { Personnel: 1 } });
    if (path === "/data/stories.json")
      return Response.json([{ id: "static-fallback" }]);
    if (path === "/data/ukraine-pulse.json")
      return Response.json({ updated_at: "static-pulse" });
    if (path === "/data/power.json")
      return Response.json({ updated_at: "static-power", regions: { kyiv: {} } });
    if (path === "/rss.xml")
      return new Response("<rss>static</rss>", {
        headers: { "content-type": "application/rss+xml" },
      });
    if (path === "/uk/rss.xml")
      return new Response("<rss>static-uk</rss>", {
        headers: { "content-type": "application/rss+xml" },
      });
    if (path === "/news-sitemap.xml")
      return new Response("<urlset>static-news</urlset>", {
        headers: { "content-type": "application/xml" },
      });
    if (path === "/media/photo-15.webp")
      return new Response("static-photo", {
        headers: { "content-type": "image/webp" },
      });
    if (path === "/app.js")
      return new Response("console.log(1)", {
        headers: { "content-type": "text/javascript" },
      });
    if (path === "/fonts/inter-400.woff2")
      return new Response("font", {
        headers: { "content-type": "font/woff2" },
      });
    return new Response("missing", { status: 404 });
  },
};

const cacheStore = new Map();
globalThis.caches = {
  default: {
    async match(req) {
      const key = typeof req === "string" ? req : req.url;
      const hit = cacheStore.get(key);
      return hit ? hit.clone() : undefined;
    },
    async put(req, res) {
      const key = typeof req === "string" ? req : req.url;
      cacheStore.set(key, res.clone());
    },
  },
};

let originMode = "ok";
const originCalls = [];

globalThis.fetch = async (input, init = {}) => {
  const url = new URL(typeof input === "string" ? input : input.url);
  originCalls.push({
    href: url.href,
    method: init.method || "GET",
    timeout: Boolean(init.signal),
    cacheTtl: init.cf?.cacheTtl,
    cacheEverything: init.cf?.cacheEverything,
  });
  if (originMode === "throw") throw new Error("origin down");
  if (originMode === "fail")
    return Response.json({ ok: false, error: "origin" }, { status: 502 });
  if (url.origin !== ORIGIN) return new Response("unexpected origin", { status: 599 });
  const path = url.pathname;
  if (path === "/data/stories.json")
    return Response.json([
      {
        id: "brief-2-1",
        slot: "hero",
        desk: "Kyiv",
        topic: "Defense",
        kind: "Brief",
        image: "media/hero.webp",
        alt: "Hero photo",
        publishedAt: new Date().toISOString(),
        translations: {
          en: {
            title: "Hero headline",
            deck: "Hero deck",
            alt: "Hero photo",
            topic: "Defense",
            body: ["Live English body."],
          },
          uk: {
            title: "Живий український заголовок",
            deck: "Живий український лід.",
            body: ["Живий український текст."],
          },
        },
      },
      {
        id: "brief-old",
        publishedAt: "2026-12-01T00:00:00Z",
        desk: "Defense",
        image: "media/photo-9.webp",
        translations: {
          en: {
            title: "Old English title",
            deck: "Old English deck.",
            body: ["Old English body."],
          },
          uk: {
            title: "Старий український заголовок",
            deck: "Старий український лід.",
            body: ["Старий український текст."],
          },
        },
      },
    ]);
  if (path === "/data/story.json") {
    const id = url.searchParams.get("id") || url.searchParams.get("slug") || "";
    if (!id || id === "bad")
      return Response.json({ ok: false, error: "bad id" }, { status: 400 });
    if (id === "missing-id")
      return Response.json({ ok: false, error: "not found" }, { status: 404 });
    return Response.json({ id });
  }
  if (path === "/data/briefs-status.json")
    return Response.json({ ok: true, stored: 12 });
  if (path === "/data/sport.json")
    return Response.json({ league: [{ id: "sport-1" }] });
  if (path === "/data/losses.json")
    return Response.json({ date: "2026-12-22", totals: { Personnel: 9 } });
  if (path === "/data/ukraine-pulse.json")
    return Response.json({ updated_at: "live-pulse" });
  if (path === "/data/power-outages.json")
    return Response.json({ updatedAt: "live-outages", regions: {} });
  if (path === "/data/power-outages/kyiv.json")
    return Response.json({ region: "kyiv", groups: [] });
  if (path === "/data/power.json")
    return Response.json(
      {
        updated_at: "live-power",
        regions: { kyiv: {}, "kyiv-oblast": {}, dnipro: {} },
      },
      { headers: { "cache-control": "no-cache" } },
    );
  if (path === "/rss.xml")
    return new Response("<rss>live</rss>", {
      headers: { "content-type": "application/rss+xml" },
    });
  if (path === "/media/1b7728f753678df73c5e.jpg")
    return new Response("aws-jpeg", {
      headers: { "content-type": "image/jpeg" },
    });
  if (path === "/media/photo-15.webp")
    return new Response("origin-should-not-win", {
      headers: { "content-type": "image/webp" },
    });
  return Response.json({ ok: false, error: "not found" }, { status: 404 });
};

const env = { ASSETS: assets, FEED_ORIGIN: ORIGIN };

async function hit(path, currentEnv = env) {
  return worker.fetch(
    new Request("https://thekyivfrontline.com" + path),
    currentEnv,
  );
}

originMode = "ok";
originCalls.length = 0;
cacheStore.clear();

assert.equal((await hit("/data/stories.json")).status, 200);
assert.equal((await (await hit("/data/stories.json")).json())[0].id, "brief-2-1");
assert.equal((await (await hit("/data/story.json?id=brief-2-1")).json()).id, "brief-2-1");
assert.equal((await hit("/data/story.json?id=bad")).status, 400);
assert.equal((await hit("/data/story.json?id=missing-id")).status, 404);
assert.equal((await (await hit("/data/briefs-status.json")).json()).stored, 12);
assert.equal((await (await hit("/data/sport.json")).json()).league[0].id, "sport-1");
assert.equal((await (await hit("/data/losses.json")).json()).totals.Personnel, 9);
assert.equal((await (await hit("/data/ukraine-pulse.json")).json()).updated_at, "live-pulse");
assert.equal((await (await hit("/data/power-outages.json")).json()).updatedAt, "live-outages");
assert.equal((await (await hit("/data/power-outages/kyiv.json")).json()).region, "kyiv");
const livePower = await hit("/data/power.json");
assert.equal(livePower.status, 200);
assert.equal((await livePower.json()).updated_at, "live-power");
assert.equal(livePower.headers.get("cache-control"), "public, max-age=60, s-maxage=60");
const apiPower = await hit("/api/power");
assert.equal(apiPower.status, 200);
assert.equal((await apiPower.json()).updated_at, "live-power");
assert.equal(apiPower.headers.get("cache-control"), "public, max-age=60, s-maxage=60");
assert.equal(await (await hit("/rss.xml")).text(), "<rss>live</rss>");
const ukRss = await hit("/uk/rss.xml");
assert.equal(ukRss.status, 200);
assert.match(ukRss.headers.get("content-type"), /application\/rss\+xml/);
const ukRssText = await ukRss.text();
assert.match(ukRssText, /<rss version="2.0" xmlns:media="https:\/\/search\.yahoo\.com\/mrss\/"/);
assert.match(ukRssText, /<language>uk<\/language>/);
assert.match(ukRssText, /Живий український заголовок/);
assert.match(ukRssText, /<category>Київ<\/category>/);
assert.match(ukRssText, /<guid isPermaLink="true">/);
const newsSitemap = await hit("/news-sitemap.xml");
assert.equal(newsSitemap.status, 200);
const newsSitemapText = await newsSitemap.text();
assert.match(
  newsSitemapText,
  /xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9"/,
);
assert.match(
  newsSitemapText,
  /xmlns:news="http:\/\/www\.google\.com\/schemas\/sitemap-news\/0\.9"/,
);
assert.match(newsSitemapText, /brief-2-1/);
assert.equal(newsSitemapText.includes("brief-old"), false);
assert.match(newsSitemapText, /<news:name>The Kyiv Frontline<\/news:name>/);
assert.match(newsSitemapText, /<news:language>en<\/news:language>/);
assert.match(newsSitemapText, /Hero headline/);

const storiesCall = originCalls.find((c) => c.href === ORIGIN + "/data/stories.json");
assert.ok(storiesCall);
assert.equal(storiesCall.timeout, true);
assert.equal(storiesCall.cacheTtl, 60);
assert.equal(storiesCall.cacheEverything, true);
assert.ok(
  originCalls.some((c) => c.href === ORIGIN + "/data/story.json?id=brief-2-1"),
);
const powerCall = originCalls.find((c) => c.href === ORIGIN + "/data/power.json");
assert.ok(powerCall);
assert.equal(powerCall.timeout, true);
assert.equal(powerCall.cacheTtl, 60);
assert.equal(powerCall.cacheEverything, true);
assert.equal(
  originCalls.some((c) => c.href === ORIGIN + "/api/power"),
  false,
);
assert.ok(originCalls.filter((c) => c.href === ORIGIN + "/data/power.json").length >= 1);

assert.equal(await (await hit("/media/photo-15.webp")).text(), "static-photo");
assert.equal(
  originCalls.some((c) => c.href === ORIGIN + "/media/photo-15.webp"),
  false,
);
assert.equal(
  await (await hit("/media/1b7728f753678df73c5e.jpg")).text(),
  "aws-jpeg",
);
const mediaCall = originCalls.find(
  (c) => c.href === ORIGIN + "/media/1b7728f753678df73c5e.jpg",
);
assert.ok(mediaCall);
assert.equal(mediaCall.cacheTtl, 86400);
assert.equal(mediaCall.cacheEverything, true);

assert.equal((await hit("/article/brief-2-1")).status, 200);
assert.match(await (await hit("/article/brief-2-1")).text(), /<main tabindex="-1"><\/main>/);
const homeHtml = await (await hit("/")).text();
assert.match(homeHtml, /rel="preload" as="image" href="\/media\/hero.webp"/);
assert.match(homeHtml, /fetchpriority="high"/);
assert.match(homeHtml, /Hero headline/);
assert.match(homeHtml, /src="media\/hero.webp"/);
assert.equal(
  (await hit("/app.js")).headers.get("cache-control"),
  "public, max-age=2592000",
);
assert.equal(
  (await hit("/fonts/inter-400.woff2")).headers.get("cache-control"),
  "public, max-age=2592000",
);
assert.equal(
  (await hit("/media/photo-15.webp")).headers.get("cache-control"),
  "public, max-age=31536000, immutable",
);
assert.equal(
  (await hit("/")).headers.get("cache-control"),
  "public, max-age=0, must-revalidate",
);
assert.equal(
  (await hit("/data/stories.json")).headers.get("cache-control"),
  "public, max-age=60, s-maxage=60",
);
assert.equal((await hit("/article/ukraine-daily-2026-12-18")).status, 404);
assert.equal((await hit("/editions/2026-12-18")).status, 404);
assert.equal((await hit("/archive")).status, 200);
assert.equal((await hit("/power")).status, 200);
assert.equal((await hit("/this-path-does-not-exist-xyz")).status, 404);
assert.match(await (await hit("/this-path-does-not-exist-xyz")).text(), /404/);

originMode = "fail";
const cachedStories = await hit("/data/stories.json");
assert.equal(cachedStories.status, 200);
assert.equal((await cachedStories.json())[0].id, "brief-2-1");

cacheStore.clear();
const fallback = await hit("/data/stories.json");
assert.equal(fallback.status, 200);
assert.equal((await fallback.json())[0].id, "static-fallback");
assert.equal((await (await hit("/data/losses.json")).json()).totals.Personnel, 1);
assert.equal((await (await hit("/data/ukraine-pulse.json")).json()).updated_at, "static-pulse");
assert.equal(await (await hit("/rss.xml")).text(), "<rss>static</rss>");
assert.equal(await (await hit("/uk/rss.xml")).text(), "<rss>static-uk</rss>");
assert.equal(
  await (await hit("/news-sitemap.xml")).text(),
  "<urlset>static-news</urlset>",
);
assert.equal((await hit("/data/sport.json")).status, 502);
assert.equal((await hit("/data/power-outages.json")).status, 502);
assert.equal((await hit("/data/power.json")).status, 502);
assert.equal((await hit("/api/power")).status, 502);
assert.equal((await hit("/data/power.json")).headers.get("cache-control"), "no-store");

originMode = "throw";
cacheStore.clear();
const thrown = await hit("/data/stories.json");
assert.equal(thrown.status, 200);
assert.equal((await thrown.json())[0].id, "static-fallback");
assert.equal((await hit("/data/sport.json")).status, 503);
assert.equal((await hit("/data/power.json")).status, 503);
assert.equal((await hit("/api/power")).status, 503);
assert.equal(await (await hit("/media/photo-15.webp")).text(), "static-photo");
assert.equal((await hit("/media/1b7728f753678df73c5e.jpg")).status, 404);

console.log("site worker checks passed");
