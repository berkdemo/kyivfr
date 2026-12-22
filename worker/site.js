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
]);

const BRIEF_EXACT = new Set([
  "/data/stories.json",
  "/data/briefs-status.json",
  "/data/sport.json",
  "/data/story.json",
  "/data/losses.json",
  "/data/ukraine-pulse.json",
  "/rss.xml",
]);

function briefPath(path) {
  return (
    BRIEF_EXACT.has(path) ||
    path.startsWith("/article/brief-") ||
    path.startsWith("/article/ukraine-daily-") ||
    path.startsWith("/editions/")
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

async function fromBriefs(req, env) {
  if (!env.BRIEFS) return null;
  try {
    return await env.BRIEFS.fetch(req);
  } catch (e) {
    return Response.json(
      { ok: false, error: e.message || e.name, worker: "kyivfr-briefs" },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;
    if (briefPath(path)) {
      const live = await fromBriefs(req, env);
      if (live && live.ok) return live;
      if (
        path === "/data/losses.json" ||
        path === "/data/ukraine-pulse.json" ||
        path === "/data/stories.json" ||
        path === "/rss.xml"
      ) {
        const fallback = await env.ASSETS.fetch(req);
        if (fallback.ok) return fallback;
      }
      if (live) return live;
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
