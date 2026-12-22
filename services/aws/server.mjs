// Runs the site on the AWS server: the same code as worker/site.js, without Cloudflare.
// nginx -> PORT (public routes). PORT + 1 is the plain site that live-data.mjs builds its pages from.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { Readable } from "node:stream";
import liveData from "./live-data.mjs";

const PORT = Number(process.env.PORT || 8790);
const DIST = process.env.DIST || new URL("../../dist", import.meta.url).pathname;
const FEED_ORIGIN = process.env.FEED_ORIGIN || "http://127.0.0.1";
const THREATS = process.env.THREATS_URL || "http://127.0.0.1:8788/api/threats";
const SITE = "https://thekyivfrontline.com";
const PLAIN = "http://127.0.0.1:" + (PORT + 1);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".geojson": "application/json",
  ".xml": "application/xml",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
};

// Small in-memory stand-in for the Workers cache, limited in time and size.
const kept = new Map();
const urlOf = (key) => (typeof key === "string" ? key : key.url);
globalThis.caches = {
  default: {
    async match(key) {
      const hit = kept.get(urlOf(key));
      if (!hit) return undefined;
      if (hit.until < Date.now()) return void kept.delete(urlOf(key));
      return new Response(hit.body, { headers: hit.headers });
    },
    async put(key, response) {
      const age = Number(/max-age=(\d+)/.exec(response.headers.get("cache-control"))?.[1] || 0);
      const body = await response.arrayBuffer();
      if (!age || body.byteLength > 2e6) return;
      kept.delete(urlOf(key));
      kept.set(urlOf(key), {
        body,
        headers: [...response.headers],
        until: Date.now() + Math.min(age, 300) * 1000,
      });
      while (kept.size > 60) kept.delete(kept.keys().next().value);
    },
  },
};
const { default: site } = await import("../../worker/site.js");

const ASSETS = {
  async fetch(req) {
    const path = decodeURIComponent(new URL(req.url || req).pathname);
    const base = normalize(path).replace(/^(\.\.[/\\])+/, "");
    const tries = extname(base) ? [base] : [join(base, "index.html")];
    for (const name of tries) {
      const file = join(DIST, name);
      if (!file.startsWith(DIST) || /\/[._]/.test(name)) break;
      try {
        return new Response(await readFile(file), {
          headers: { "content-type": TYPES[extname(file)] || "application/octet-stream" },
        });
      } catch {}
    }
    return new Response("Not found", { status: 404 });
  },
};
const feeds = new Map();
const env = {
  ASSETS,
  FEED_ORIGIN,
  FEEDS: {
    async get(key) {
      return feeds.get(key) ?? null;
    },
    async put(key, value) {
      feeds.set(key, JSON.parse(value));
    },
  },
};
const ctx = { waitUntil: (job) => job.catch(() => {}) };

async function sitemap() {
  const stories = await fetch(FEED_ORIGIN + "/data/stories.json").then((r) => r.json());
  const fixed = await readFile(join(DIST, "sitemap.xml"), "utf8").catch(() => "");
  const urls = new Set([...fixed.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]));
  for (const story of stories)
    if (/^[\w-]+$/.test(story.id)) urls.add(SITE + "/article/" + story.id);
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      [...urls].map((u) => "<url><loc>" + u + "</loc></url>").join("") +
      "</urlset>",
    { headers: { "content-type": "application/xml", "cache-control": "public, max-age=600" } },
  );
}

const LIVE = new Set([
  "/api/alerts",
  "/api/civil-notices",
  "/data/threats.json",
  "/data/wire.json",
  "/radar",
  "/radar/",
  "/radar-core.js",
  "/hub.js",
]);
const live = (path) => LIVE.has(path) || /^\/(ukraine|article)(\/|$)/.test(path);

async function publicRoutes(req) {
  const url = new URL(req.url);
  if (url.pathname === "/api/threats")
    return fetch(THREATS, { signal: AbortSignal.timeout(5000) });
  if (url.pathname === "/sitemap.xml") return sitemap();
  if (url.pathname === "/data/site-config.json") {
    // Radar data comes from this same server, not from the Cloudflare bridge.
    const config = JSON.parse(await readFile(join(DIST, "data/site-config.json"), "utf8"));
    delete config.radarApiBase;
    return Response.json(config, { headers: { "cache-control": "public, max-age=60" } });
  }
  if (live(url.pathname)) {
    const res = await liveData.fetch(
      new Request(PLAIN + url.pathname + url.search, { method: req.method }),
      env,
      ctx,
    );
    if (res.status < 500 && !(res.status === 404 && url.pathname.startsWith("/article/")))
      return res;
    if (url.pathname.startsWith("/api/") || url.pathname.startsWith("/data/")) return res;
  }
  return site.fetch(req, env, ctx);
}

function listen(port, handle, origin) {
  createServer(async (req, res) => {
    let out;
    try {
      if (req.method !== "GET" && req.method !== "HEAD")
        out = new Response("Method not allowed", { status: 405 });
      else out = await handle(new Request(origin + req.url, { method: req.method }));
    } catch (error) {
      console.error(req.url, error.message);
      out = new Response("Temporarily unavailable", {
        status: 503,
        headers: { "cache-control": "no-store" },
      });
    }
    const headers = Object.fromEntries(out.headers);
    // fetch() already unpacked the body.
    delete headers["content-encoding"];
    delete headers["content-length"];
    delete headers["transfer-encoding"];
    delete headers.connection;
    res.writeHead(out.status, headers);
    if (req.method === "HEAD" || !out.body) return res.end();
    Readable.fromWeb(out.body).on("error", () => res.destroy()).pipe(res);
  }).listen(port, "127.0.0.1");
}
listen(PORT + 1, (req) => site.fetch(req, env, ctx), SITE);
listen(PORT, publicRoutes, SITE);
const refresh = () => liveData.scheduled({}, env).catch((e) => console.error("wire", e.message));
refresh();
setInterval(refresh, 10 * 60e3).unref();
console.log("site on " + PORT);
