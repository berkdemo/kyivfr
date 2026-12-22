import assert from "node:assert/strict";
import worker from "../worker/site.js";

const assets = {
  async fetch(req) {
    const path = new URL(
      typeof req === "string" ? req : req.url || String(req),
      "https://thekyivfrontline.com",
    ).pathname;
    if (path === "/" || path === "/index.html" || path === "/latest")
      return new Response("<html>home</html>", {
        headers: { "content-type": "text/html" },
      });
    if (path === "/data/losses.json")
      return Response.json({ date: "2026-12-18", totals: { Personnel: 1 } });
    if (path === "/data/stories.json")
      return Response.json([{ id: "static-fallback" }]);
    if (path === "/rss.xml")
      return new Response("<rss>static</rss>", {
        headers: { "content-type": "application/rss+xml" },
      });
    return new Response("missing", { status: 404 });
  },
};

const briefs = {
  async fetch(req) {
    const path = new URL(req.url).pathname;
    if (path === "/data/stories.json" && !new URL(req.url).searchParams.has("fail"))
      return Response.json([{ id: "brief-2-1" }]);
    if (path === "/data/stories.json")
      return Response.json({ ok: false, error: "D1_ERROR" }, { status: 500 });
    if (path === "/rss.xml")
      return new Response("<rss></rss>", {
        headers: { "content-type": "application/rss+xml" },
      });
    return new Response("no", { status: 404 });
  },
};

const env = { ASSETS: assets, BRIEFS: briefs };

async function hit(path) {
  return worker.fetch(new Request("https://thekyivfrontline.com" + path), env);
}

assert.equal((await hit("/data/stories.json")).status, 200);
assert.equal((await (await hit("/data/stories.json")).json())[0].id, "brief-2-1");
assert.equal((await hit("/rss.xml")).status, 200);
assert.equal((await hit("/archive")).status, 200);
assert.equal((await hit("/this-path-does-not-exist-xyz")).status, 404);
assert.match(await (await hit("/this-path-does-not-exist-xyz")).text(), /404/);
const failed = {
  async fetch() {
    return Response.json({ ok: false, error: "D1_ERROR" }, { status: 500 });
  },
};
const fallback = await worker.fetch(
  new Request("https://thekyivfrontline.com/data/stories.json"),
  { ASSETS: assets, BRIEFS: failed },
);
assert.equal(fallback.status, 200);
assert.equal((await fallback.json())[0].id, "static-fallback");
console.log("site worker checks passed");
