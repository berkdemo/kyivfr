import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "playwright-core";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

const hubJs = read("hub.js");
const hubCss = read("hub.css");
const powerJs = read("power.js");
const powerCss = read("power.css");

assert.match(hubJs, /id="fxTicker"/);
assert.match(hubJs, /paintTicker/);
assert.match(hubJs, /fuelQuote/);
assert.match(hubJs, /region-mast/);
assert.match(hubJs, /pulseSection/);
assert.match(hubJs, /All clear/);
assert.match(hubCss, /@keyframes fx-marquee/);
assert.match(hubCss, /prefers-reduced-motion:\s*reduce/);
assert.match(hubCss, /fx-ticker:hover/);
assert.match(hubCss, /animation-play-state:\s*paused/);
assert.match(powerJs, /rightNow/);
assert.match(powerJs, /nowMark/);
assert.match(powerJs, /Power monitor/);
assert.match(powerJs, /pm-kicker/);
assert.doesNotMatch(
	powerJs,
	/pm-crumb[\s\S]{0,400}esc\(c\.name\(s\)\)/,
);
assert.match(powerCss, /pm-region/);
assert.match(powerCss, /is-end/);
assert.match(powerCss, /repeat\(3,\s*minmax\(0,\s*1fr\)\)/);

const mime = {
	".html": "text/html; charset=utf-8",
	".js": "text/javascript; charset=utf-8",
	".css": "text/css; charset=utf-8",
	".json": "application/json; charset=utf-8",
	".svg": "image/svg+xml",
	".webp": "image/webp",
	".xml": "application/xml",
	".txt": "text/plain; charset=utf-8",
};

function startServer() {
	return new Promise((resolve) => {
		const server = http.createServer((req, res) => {
			const url = new URL(req.url, "http://127.0.0.1");
			let file = decodeURIComponent(url.pathname);
			if (file.endsWith("/")) file += "index.html";
			const abs = path.join(root, file);
			if (
				abs.startsWith(root) &&
				fs.existsSync(abs) &&
				fs.statSync(abs).isFile()
			) {
				res.writeHead(200, {
					"content-type": mime[path.extname(abs)] || "application/octet-stream",
				});
				fs.createReadStream(abs).pipe(res);
				return;
			}
			if (path.extname(file)) {
				res.writeHead(404);
				res.end("missing");
				return;
			}
			const html = fs
				.readFileSync(path.join(root, "index.html"), "utf8")
				.replace("<html lang=en>", '<html lang=en><base href="/">');
			res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
			res.end(html);
		});
		server.listen(0, "127.0.0.1", () => resolve(server));
	});
}

const chrome = [
	process.env.CHROMIUM,
	"/usr/bin/google-chrome",
	"/usr/bin/chromium",
	"/usr/bin/chromium-browser",
].find((p) => p && fs.existsSync(p));

if (!chrome) {
	console.log("region-ui source checks passed; browser skipped");
	process.exit(0);
}

const server = await startServer();
const { port } = server.address();
const origin = "http://127.0.0.1:" + port;
const browser = await chromium.launch({
	executablePath: chrome,
	args: ["--no-sandbox"],
});

try {
	for (const viewport of [
		{ width: 1440, height: 900 },
		{ width: 390, height: 844 },
	]) {
		const page = await browser.newPage({ viewport });
		page.setDefaultTimeout(12000);
		const errors = [];
		page.on("pageerror", (e) => errors.push(String(e)));

		await page.goto(origin + "/?lang=en");
		await page.waitForSelector("html[data-ready]");
		await page.waitForSelector("#fxTicker .fx-item");
		const home = await page.evaluate(() => {
			const nav = document.querySelector("nav");
			const ticker = document.getElementById("fxTicker");
			const navBox = nav.getBoundingClientRect();
			const tickBox = ticker.getBoundingClientRect();
			return {
				afterNav: ticker.previousElementSibling === nav,
				fullWidth: Math.abs(tickBox.width - innerWidth) < 2,
				belowNav: tickBox.top >= navBox.bottom - 1,
				height: tickBox.height,
				text: ticker.innerText,
				scroll: document.documentElement.scrollWidth <= innerWidth + 1,
			};
		});
		assert.equal(home.afterNav, true, "ticker sits directly under category nav");
		assert.equal(home.fullWidth, true, "ticker is full width");
		assert.equal(home.belowNav, true, "ticker is below the nav");
		assert.ok(home.height >= 32 && home.height <= 40, "ticker height " + home.height);
		assert.match(home.text, /NBU/);
		assert.match(home.text, /USD/);
		assert.match(home.text, /A-95/);
		assert.equal(home.scroll, true, "homepage has no horizontal overflow");

		await page.goto(origin + "/ukraine/kyiv-oblast?lang=en");
		await page.waitForSelector("html[data-ready]");
		await page.waitForSelector(".region-mast");
		await page.waitForSelector("#fxTicker .fx-item");
		await page.waitForSelector(".econ-src");
		const region = await page.evaluate(() => {
			const pulse = document.getElementById("ua-pulse");
			const pulseText = pulse ? pulse.innerText : "";
			return {
				title: document.querySelector(".region-title")?.textContent,
				back: document.querySelector(".region-back")?.textContent,
				select: !!document.getElementById("uaRegion"),
				alert: document.querySelector(".region-alert")?.innerText || "",
				kicker: document.querySelector(".pm-kicker")?.textContent || "",
				beige: getComputedStyle(document.querySelector(".pm-region")).backgroundColor,
				pulseHidden: !pulse || !/unavailable/i.test(pulseText),
				econFooter: !!document.querySelector(".econ-src"),
				srcCount: document.querySelectorAll(".pm-src").length,
				ticker: document.getElementById("fxTicker")?.innerText || "",
				scroll: document.documentElement.scrollWidth <= innerWidth + 1,
			};
		});
		assert.equal(region.title, "Kyiv Oblast");
		assert.match(region.back, /All regions/);
		assert.equal(region.select, true);
		assert.ok(region.alert.length > 0, "air alert strip is present");
		assert.match(region.kicker, /Power monitor/i);
		assert.equal(region.beige, "rgb(255, 255, 255)");
		assert.equal(region.pulseHidden, true, "empty regional pulse stays hidden");
		assert.equal(region.econFooter, true);
		assert.ok(region.srcCount <= 1, "power source is not duplicated");
		assert.match(region.ticker, /A-95/);
		assert.equal(region.scroll, true, "region page has no horizontal overflow");
		assert.deepEqual(errors, []);
		await page.close();
	}
	console.log("FX ticker and regional desk checks passed");
} finally {
	await browser.close();
	server.close();
}
