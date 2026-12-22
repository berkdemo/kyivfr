import fs from "node:fs";
import { chromium } from "playwright-core";

const base = (process.argv[2] || "http://127.0.0.1:8395").replace(/\/$/, "");
const regions = JSON.parse(fs.readFileSync("data/regions.json", "utf8"));
const keys = Object.keys(regions);
const CITY_FEED = {
	kyiv: "kyiv",
	dnipro: "dnipro",
	lviv: "lviv-oblast",
	lutsk: "volyn-oblast",
	uzhhorod: "zakarpattia-oblast",
	odesa: "odesa-oblast",
	kharkiv: "kharkiv-oblast",
	zaporizhzhia: "zaporizhzhia-oblast",
	"ivano-frankivsk": "ivano-frankivsk-oblast",
	vinnytsia: "vinnytsia-oblast",
	poltava: "poltava-oblast",
	mykolaiv: "mykolaiv-oblast",
	sumy: "sumy-oblast",
	chernihiv: "chernihiv-oblast",
	cherkasy: "cherkasy-oblast",
	chernivtsi: "chernivtsi-oblast",
	donetsk: "donetsk-oblast",
	kherson: "kherson-oblast",
	khmelnytskyi: "khmelnytskyi-oblast",
	kropyvnytskyi: "kirovohrad-oblast",
	luhansk: "luhansk-oblast",
	rivne: "rivne-oblast",
	ternopil: "ternopil-oblast",
	zhytomyr: "zhytomyr-oblast",
	mariupol: "donetsk-oblast",
	"kryvyi-rih": "dnipropetrovsk-oblast",
	kramatorsk: "donetsk-oblast",
	simferopol: "autonomous-republic-of-crimea",
	sevastopol: "autonomous-republic-of-crimea",
};
const feedKey = (s) => CITY_FEED[s] || s;

const power = await fetch(base + "/data/power.json").then((r) => r.json());
const live = power?.regions || {};

const chrome = [
	process.env.CHROMIUM,
	"/usr/bin/google-chrome",
	"/usr/bin/chromium",
	"/usr/bin/chromium-browser",
].find((p) => p && fs.existsSync(p));

const browser = await chromium.launch({
	executablePath: chrome,
	args: ["--no-sandbox"],
});

const ignoreConsole = (text) =>
	/kyivfr-public-bridge|CORS policy|ERR_FAILED|Failed to load resource|Content Security Policy/.test(
		text,
	);

async function open(path, viewport = { width: 1440, height: 900 }) {
	const page = await browser.newPage({ viewport });
	const errors = [];
	page.on("pageerror", (e) => errors.push(String(e.message || e)));
	page.on("console", (m) => {
		if (m.type() === "error" && !ignoreConsole(m.text())) errors.push(m.text());
	});
	const resp = await page.goto(base + path, {
		waitUntil: "domcontentloaded",
		timeout: 20000,
	});
	return { page, errors, status: resp?.status() || 0 };
}

const rows = [];
let failed = 0;

{
	const { page, errors, status } = await open("/ukraine?view=power&lang=en");
	await page.waitForSelector(".pm[data-pm=index]", { timeout: 15000 });
	await page.waitForSelector(".pm-reg", { timeout: 15000 });
	await page.waitForFunction(
		() => document.querySelectorAll(".pm-reg.s-scheduled, .pm-reg.s-emergency, .pm-reg.s-normal").length >= 18,
		{ timeout: 15000 },
	);
	const hub = await page.evaluate(() => {
		const colored = [...document.querySelectorAll(".pm-reg")]
			.filter((el) => !el.classList.contains("s-none"))
			.map((el) => el.getAttribute("data-k"));
		return {
			title: document.title,
			colored: [...new Set(colored)],
			recent: document.querySelectorAll(".pm-side li").length,
		};
	});
	await page.selectOption("#pmRegionSel", "ivano-frankivsk-oblast");
	await page.waitForFunction(
		() => document.querySelectorAll("#pmGroupSel option").length >= 8,
	);
	const groups = await page.$$eval("#pmGroupSel option", (opts) =>
		opts.map((o) => o.value).filter(Boolean),
	);
	await page.click("#pmGo");
	await page.waitForSelector(".pm[data-pm=region]", { timeout: 10000 });
	const landed = page.url();
	const hubOk =
		status === 200 &&
		hub.title &&
		hub.colored.includes("ivano-frankivsk-oblast") &&
		hub.colored.includes("lviv-oblast") &&
		hub.colored.includes("kyiv") &&
		groups.length >= 8 &&
		/ivano-frankivsk-oblast/.test(landed) &&
		!errors.length;
	if (!hubOk) failed++;
	console.log(
		[
			"HUB",
			hubOk ? "PASS" : "FAIL",
			"status=" + status,
			"colored=" + hub.colored.length,
			"groups=" + groups.length,
			"recent=" + hub.recent,
			errors.join(" | "),
		].join("\t"),
	);
	await page.close();
}

{
	const { page, errors, status } = await open("/power?lang=en");
	await page.waitForSelector(".pm[data-pm=index]", { timeout: 15000 });
	const ok = status === 200 && !errors.length;
	if (!ok) failed++;
	console.log(["POWER_ROUTE", ok ? "PASS" : "FAIL", "status=" + status, errors.join(" | ")].join("\t"));
	await page.close();
}

for (const key of keys) {
	const feed = live[key] || live[feedKey(key)];
	const queues = feed ? Object.keys(feed.queues || {}).length : 0;
	const hasData = queues > 0;
	const { page, errors, status } = await open("/ukraine/" + key + "?lang=en");
	let detail = {};
	try {
		await page.waitForSelector(".pm[data-pm=region]", { timeout: 15000 });
		await page.waitForFunction(
			(needSchedule) =>
				needSchedule
					? document.querySelectorAll(".pm-chips button").length > 0 &&
						document.querySelectorAll("#pmBar i").length === 48
					: !!document.querySelector(".pm-empty") ||
						/no data/i.test(
							document.querySelector(".pm-badge")?.textContent || "",
						),
			hasData,
			{ timeout: 15000 },
		);
		detail = await page.evaluate(() => ({
			title: document.title,
			heading:
				document.querySelector(".pm-rhead h2")?.textContent ||
				document.querySelector(".region-title")?.textContent ||
				"",
			chips: document.querySelectorAll(".pm-chips button").length,
			bar: document.querySelectorAll("#pmBar i").length,
			empty: document.querySelector(".pm-empty")?.textContent || "",
			badge: document.querySelector(".pm-badge")?.textContent || "",
		}));
		if (detail.chips) {
			await page.click(".pm-chips button");
		}
	} catch (e) {
		detail.error = String(e.message || e);
	}
	const ok =
		status === 200 &&
		detail.title &&
		detail.heading &&
		!errors.length &&
		!detail.error &&
		(hasData
			? detail.chips === queues && detail.bar === 48
			: Boolean(detail.empty || detail.badge));
	if (!ok) failed++;
	rows.push({
		key,
		name: regions[key][0],
		status: ok ? "PASS" : "FAIL",
		http: status,
		mode: feed?.mode || "none",
		queues,
		chips: detail.chips || 0,
		bar: detail.bar || 0,
		note: hasData ? "schedule" : detail.empty || detail.badge || "no data",
		errors: errors.join(" | ") || detail.error || "",
	});
	await page.close();
}

console.log(
	"REGION\tSTATUS\tHTTP\tMODE\tQUEUES\tCHIPS\tBAR\tNOTE",
);
for (const row of rows) {
	console.log(
		[
			row.name,
			row.status,
			row.http,
			row.mode,
			row.queues,
			row.chips,
			row.bar,
			row.note.replace(/\s+/g, " ").slice(0, 80),
			row.errors,
		].join("\t"),
	);
}

await browser.close();
if (failed) {
	console.error("FAILED", failed);
	process.exit(1);
}
console.log("ALL", rows.length, "region pages passed");
