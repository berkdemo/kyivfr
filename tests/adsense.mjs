import assert from "node:assert/strict";
import fs from "node:fs";
import worker from "../worker/site.js";

const ADS_LINE = "google.com, pub-5188455236293772, DIRECT, f08c47fec0942fa0";
const ADSENSE_META =
  /<meta\s+name="google-adsense-account"\s+content="ca-pub-5188455236293772"\s*>/;
const ADSENSE_SCRIPT =
  /<script\s+async(?:=(?:"")?)?\s+src="https:\/\/pagead2\.googlesyndication\.com\/pagead\/js\/adsbygoogle\.js\?client=ca-pub-5188455236293772"\s+crossorigin="anonymous"\s*><\/script>/;

function adsTxtBody(text) {
  return text.replace(/\r\n/g, "\n").replace(/\n$/, "");
}

function headRegion(html) {
  const explicit = html.match(/<head[\s\S]*?<\/head>/i);
  if (explicit) return explicit[0];
  return html.split(/<body[\s>]|<div id="progress"|<header[\s>]/i)[0];
}

function assertHeadTags(html, label) {
  const head = headRegion(html);
  assert.ok(head.length > 0, label + " is missing head metadata");
  assert.match(head, ADSENSE_META, label + " is missing AdSense account meta");
  assert.match(
    head,
    ADSENSE_SCRIPT,
    label + " is missing adsbygoogle.js verification script",
  );
  assert.equal(
    /<ins\b[^>]*class="[^"]*adsbygoogle/.test(html),
    false,
    label + " should not render visible AdSense units while ads stay disabled",
  );
}

assert.equal(adsTxtBody(fs.readFileSync("ads.txt", "utf8")), ADS_LINE);
assert.ok(
  fs.readFileSync("scripts/build-pages.mjs", "utf8").includes('"ads.txt"'),
  "build-pages.mjs must copy ads.txt into dist",
);

const sourceHtml = fs.readFileSync("index.html", "utf8");
assert.match(sourceHtml, ADSENSE_META);
assert.match(sourceHtml, ADSENSE_SCRIPT);
assert.ok(
  sourceHtml.includes(
    '<meta name="google-adsense-account" content="ca-pub-5188455236293772">',
  ),
);
assert.ok(
  sourceHtml.includes(
    '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5188455236293772" crossorigin="anonymous"></script>',
  ),
);
assert.equal(JSON.parse(fs.readFileSync("data/site-config.json", "utf8")).ads.enabled, false);

const assets = {
  async fetch(req) {
    const path = new URL(
      typeof req === "string" ? req : req.url || String(req),
      "https://thekyivfrontline.com",
    ).pathname;
    if (path === "/ads.txt")
      return new Response(fs.readFileSync("ads.txt"), {
        headers: { "content-type": "text/plain; charset=utf-8" },
      });
    if (path === "/" || path === "/index.html")
      return new Response(sourceHtml, {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    return new Response("missing", { status: 404 });
  },
};

const adsResponse = await worker.fetch(
  new Request("https://thekyivfrontline.com/ads.txt"),
  { ASSETS: assets },
);
assert.equal(adsResponse.status, 200);
assert.equal(adsResponse.headers.get("content-type"), "text/plain; charset=utf-8");
assert.equal(adsTxtBody(await adsResponse.text()), ADS_LINE);

const homeResponse = await worker.fetch(
  new Request("https://thekyivfrontline.com/"),
  { ASSETS: assets },
);
assert.equal(homeResponse.status, 200);
assertHeadTags(await homeResponse.text(), "homepage");

if (fs.existsSync("dist/ads.txt")) {
  assert.equal(adsTxtBody(fs.readFileSync("dist/ads.txt", "utf8")), ADS_LINE);
  const builtPages = [
    "dist/index.html",
    "dist/radar/index.html",
    "dist/ukraine/index.html",
  ];
  const articleDir = "dist/article";
  if (fs.existsSync(articleDir)) {
    const article = fs
      .readdirSync(articleDir)
      .find((name) => fs.existsSync(articleDir + "/" + name + "/index.html"));
    if (article) builtPages.push(articleDir + "/" + article + "/index.html");
  }
  for (const file of builtPages) {
    if (!fs.existsSync(file)) continue;
    assertHeadTags(fs.readFileSync(file, "utf8"), file);
  }
}

console.log("adsense verification checks passed");
