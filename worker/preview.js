// Browser preview of the app, for trying it before it is in the stores.
// Two feeds refuse requests from other sites, so the page asks for them here instead.
const FEEDS = {
  "https://thekyivfrontline.com/data/power.json": "SITE",
  "https://kyivfr-public-bridge.berkecankelleci.workers.dev/data/threats.json": "BRIDGE",
  "https://kyivfr-public-bridge.berkecankelleci.workers.dev/api/threats": "BRIDGE",
};
const SHIM = `<script>{const feeds=${JSON.stringify(Object.keys(FEEDS))},real=window.fetch;
window.fetch=(url,init)=>real(feeds.includes(url)?"/_feed?url="+encodeURIComponent(url):url,init)}</script>`;

export default {
  async fetch(req, env) {
    const { pathname, searchParams } = new URL(req.url);
    if (pathname === "/_feed") {
      const url = searchParams.get("url");
      if (req.method !== "GET" || !Object.hasOwn(FEEDS, url)) return new Response("Not found", { status: 404 });
      return env[FEEDS[url]].fetch(url);
    }
    // Expo names files such as [id]-1a2b.js. Asking for them encoded avoids a redirect.
    const asset = req.url.replaceAll("[", "%5B").replaceAll("]", "%5D");
    const found = await env.ASSETS.fetch(new Request(asset, req));
    const res = new Response(found.body, found);
    res.headers.set("X-Robots-Tag", "noindex");
    if (!res.headers.get("Content-Type")?.startsWith("text/html")) return res;
    return new HTMLRewriter().on("head", { element: (head) => void head.prepend(SHIM, { html: true }) }).transform(res);
  },
};
