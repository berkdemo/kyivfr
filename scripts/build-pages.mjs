import { createHash } from "node:crypto";
import fs from "node:fs";
import { chromium } from "playwright-core";
import { update, read } from "./update-feed.mjs";
const list = update();
const base = read("site-config").siteUrl;
const out = "dist";
const assets = [
	"regions.js",
	"hub.css",
	"hub.js",
	"power.css",
	"power.js",
	"media",
	"vendor",
	"radar.css",
	"radar-core.js",
	"newsroom.js",
	"data",
	"app.js",
	"language.js",
	"stories.js",
	"fonts.css",
	"fonts",
	"editorial.css",
	"bbc.css",
	"polish.css",
	"rss.xml",
	"rss-tr.xml",
	"rss-uk.xml",
	"uk/rss.xml",
	"robots.txt",
	"ads.txt",
	"sitemap.xml",
	"news-sitemap.xml",
];
function stageSite() {
	fs.mkdirSync(out, { recursive: true });
	fs.mkdirSync(out + "/uk", { recursive: true });
	for (const f of assets) fs.cpSync(f, out + "/" + f, { recursive: true });
	if (process.env.RADAR_API_BASE) {
		const cfgPath = out + "/data/site-config.json";
		const cfg = JSON.parse(fs.readFileSync(cfgPath, "utf8"));
		const radarBase = process.env.RADAR_API_BASE.replace(/\/$/, "");
		if (new URL(radarBase).protocol !== "https:")
			throw Error("RADAR_API_BASE must be https");
		cfg.radarApiBase = radarBase;
		fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2) + "\n");
	}
	// The Black Sea desk was replaced by Technology; send old links to the war desk.
	fs.writeFileSync(
		out + "/_redirects",
		"/section/black-sea /section/war-in-ukraine 301\n/power /ukraine?view=power 302\n",
	);
	for (const key of ["power", "threats", "ukraine-pulse"])
		if (read(key)?.demo) throw Error("Test data cannot be published");
	for (const file of ["alerts-demo.json", "threats-demo.json"])
		fs.rmSync(out + "/data/" + file, { force: true });
}
// CSS and JS are cached for 30 days, so every release needs new URLs.
// kyivfr-live-data serves its own short-lived copies of these two at the exact path.
const unversioned = new Set(["radar-core.js", "hub.js"]);
function versionAssets(html) {
	return html.replace(
		/(\s(?:src|href)=")(\/?)([\w\/.-]+\.(?:css|js))(")/g,
		(match, start, slash, file, end) => {
			if (unversioned.has(file) || !fs.existsSync(file)) return match;
			const hash = createHash("sha256")
				.update(fs.readFileSync(file))
				.digest("hex")
				.slice(0, 10);
			return start + slash + file + "?v=" + hash + end;
		},
	);
}
const browser = await openBrowser();
if (!browser) {
	stageSite();
	fs.writeFileSync(
		out + "/index.html",
		versionAssets(
			fs
				.readFileSync("index.html", "utf8")
				.replace("<html lang=en>", '<html lang=en><base href="/">'),
		),
	);
	console.log("Client app staged in dist");
	process.exit(0);
}
async function openBrowser() {
  const candidates = [
    process.env.CHROMIUM,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
  ].filter((path) => path && fs.existsSync(path));
  let last;
  for (const executablePath of candidates) {
    try {
      return await chromium.launch({
        executablePath,
        args: ["--no-sandbox"],
      });
    } catch (error) {
      last = error;
    }
  }
  try {
    return await chromium.launch({ args: ["--no-sandbox"] });
  } catch (error) {
    last = error;
  }
  console.warn(
    "No browser available for prerender; the client app will render pages.",
  );
  if (last) console.warn(last.message || last);
  return null;
}
try {
  const p = await browser.newPage();
  const errors = [];
  p.on("pageerror", (e) => console.error(e.stack));
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/*", (route) => {
    const u = new URL(route.request().url());
    if (u.origin !== new URL(base).origin) return route.abort();
    const path = u.pathname.slice(1);
    return route.fulfill({
      path:
        path && fs.existsSync(path) && fs.statSync(path).isFile()
          ? path
          : "index.html",
    });
  });
  await p.addInitScript(seed=>{window.prebuilding=true;window.hubSeed=seed},["threats","power","ukraine-pulse"].map(read));
  await p.goto(base);
  await p.waitForSelector("html[data-ready]", { timeout: 3000 });
  const prior = out + "/.generated-pages.json";
  const expected = await p.evaluate(() =>
    latest.map((s) => "/article/" + s.id),
  );
  if (fs.existsSync(prior))
    for (const old of JSON.parse(fs.readFileSync(prior)))
      if (/^\/article\/[a-z0-9-]+$/.test(old) && !expected.includes(old))
        fs.rmSync(out + old + "/index.html", { force: true });
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(prior, JSON.stringify(expected));
  stageSite();
  const paths = await p.evaluate(() => [
    "/",
    "/latest","/radar","/ukraine",...Object.keys(uaRegions).map(k=>"/ukraine/"+k),
    "/about",
    "/editorial-standards",
    "/corrections",
    "/contact",
    "/privacy",
    "/terms",
    "/sitemap",
    "/search",
    "/archive",
    "/saved",
    ...sections.slice(1).map((x) => "/section/" + slug(x)),
    ...latest.map((s) => "/article/" + s.id),
  ]);
  for (const path of paths) {
    const html = await p.evaluate((path) => {
      history.replaceState(null, "", path);
      render();
      const clone = document.documentElement.cloneNode(true);
      clone.removeAttribute("data-ready");
      clone.querySelectorAll('script[src*="googletagmanager.com"]').forEach((s) => s.remove());
      clone.querySelectorAll("aside.tkf-consent, aside[style*='Audience'], .tkf-consent, .tkf-consent-pref").forEach((n) => n.remove());
      clone.querySelectorAll("aside").forEach((n) => {
        if (/Audience measurement|analytics cookies/i.test(n.textContent || "")) n.remove();
      });
      clone.body?.classList.remove("consent-open");
      const base = document.createElement("base");
      base.href = "/";
      clone.querySelector("head").prepend(base);
      return "<!doctype html>" + clone.outerHTML;
    }, path);
    fs.mkdirSync(out + path, { recursive: true });
    fs.writeFileSync(
      out + path + "/index.html",
      versionAssets(html
        .replace(
          /(href="(?:vendor\/maplibre-gl\.css|radar\.css|hub\.css|power\.css|polish\.css)"[^>]*media=")all(")/g,
          "$1print$2",
        )
        .replace(/<link[^>]*data-fonts="1"[^>]*>/g, "")),
    );
  }
  fs.copyFileSync(out+"/radar/index.html",out+"/radar.html");
  if (errors.length) throw Error(errors.join(","));
  console.log(paths.length, "pages built");
} finally {
  await browser.close();
}
