import {fixtures} from "../services/ukraine-worker/fixtures.mjs";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import Ajv from "ajv";
import formats from "ajv-formats";
import { validate, kyiv } from "../services/ukraine-worker/validate.mjs";
import { apply, finalize, atomic } from "../services/ukraine-worker/worker.mjs";
import { posts, parse, economy } from "../services/ukraine-worker/collect.mjs";
const read = (p) => JSON.parse(fs.readFileSync(p));
const ajv = new Ajv({ strict: true });
formats(ajv);
for (const key of ["threats", "power", "ukraine-pulse"]) {
	const check = ajv.compile(
		read("services/ukraine-worker/schemas/" + key + ".schema.json"),
	);
	const fixture = fixtures[key];
	assert.ok(check(fixture), JSON.stringify(check.errors));
	validate(key, fixture);
	const bad = { ...fixture, updated_at: "2026-03-12T15:30:00+02:00" };
	assert(!check(bad));
	assert.throws(() => validate(key, bad));
	assert(!check({ ...fixture, unexpected: 42 }));
}
const sample = structuredClone(fixtures.power);
const schedules = sample.regions.kyiv.queues;
schedules["1.1"][0].end = "01:00";
assert.throws(() => validate("power", sample));
const now = new Date().toISOString();
const [p] = posts(
	'<div class="tgme_widget_message" data-post="sample/44"><time datetime="' +
		now +
		'"></time><div class="tgme_widget_message_text">Public<br>notice</div><a class="tgme_widget_message_photo_wrap" style="background-image:url(https://cdn1.telesco.pe/file/photo.jpg)"></a></div>',
	"sample",
);
assert.equal(p.text, "Public\nnotice");
const region = "kyiv",
	company = { region, operator: "Utility" };
const data = { regions: {} };
apply(data, "threats", {}, p, {
	reports: [
		{
			region,
			alert_active: true,
			threat_level: "uav",
			summary_en: "Private location",
		},
	],
});
const output = finalize("threats", data);
assert.equal(output.active_alert_count, 1);
assert(!JSON.stringify(output).includes("Private location"));
assert.equal(finalize("threats", data, new Date(Date.now() + 901000)), null);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kyiv-hub-"));
try {
	const file = path.join(tmp, "threats.json");
	atomic(file, output);
	assert.throws(() => atomic(file, validate("threats", {})));
	assert.deepEqual(read(file), output);
	assert.equal(fs.readdirSync(tmp).length, 1);
} finally {
	fs.rmSync(tmp, { recursive: true });
}
const queue = structuredClone(fixtures.power).regions.kyiv.queues;
const prior = global.fetch;
process.env.OPENAI_API_KEY = "local-test";
const fxFile = path.join(os.tmpdir(), "kf-fx-unit-" + process.pid + ".json");
process.env.FX_CACHE_FILE = fxFile;
fs.rmSync(fxFile, { force: true });
let tries = 0;
try {
	global.fetch = async (url, options) => {
		if (url.includes("telesco.pe"))
			return new Response("test", {
				headers: { "Content-Type": "image/jpeg" },
			});
		if (url.includes("bank.gov.ua")) {
			assert.equal(options.headers.Accept, "application/json");
			assert.match(options.headers["User-Agent"], /Mozilla\/5\.0/);
			return Response.json([
				{ cc: "USD", rate: 42 },
				{ cc: "EUR", rate: 49 },
			]);
		}
		if (url.includes("privatbank")) return new Response(null, { status: 403 });
		assert.ok(
			JSON.parse(options.body).messages[0].content[1].image_url.url.startsWith(
				"data:image/jpeg;base64,",
			),
		);
		const content = tries++
			? JSON.stringify({ date: kyiv(), mode: "scheduled", queues: queue })
			: "invalid";
		return Response.json({ choices: [{ message: { content } }] });
	};
	const result = await parse("power", company, p);
	assert.equal(tries, 2);
	assert.deepEqual(result.queues, queue);
	assert.equal((await economy.nbu()).usd, 42);
	await assert.rejects(economy.privatbank());
	global.fetch = async (url, options) => {
		assert.equal(options.headers.Accept, "application/json");
		if (url.includes("bank.gov.ua")) return new Response(null, { status: 403 });
		if (url.includes("privatbank"))
			return Response.json([
				{ ccy: "USD", buy: "40", sale: "42" },
				{ ccy: "EUR", buy: "46", sale: "48" },
			]);
		throw Error(url);
	};
	const viaCash = await economy.nbu();
	assert.equal(viaCash.usd, 41);
	assert.equal(viaCash.eur, 47);
	assert.equal((await economy.privatbank()).usd_buy, 40);
	global.fetch = async (url) => {
		if (url.includes("monobank"))
			return Response.json([
				{ currencyCodeA: 840, currencyCodeB: 980, rateBuy: 43, rateSell: 45 },
				{ currencyCodeA: 978, currencyCodeB: 980, rateBuy: 49, rateSell: 51 },
			]);
		return new Response(null, { status: 403 });
	};
	const viaMono = await economy.nbu();
	assert.equal(viaMono.usd, 44);
	assert.equal(viaMono.eur, 50);
	global.fetch = async () => new Response(null, { status: 403 });
	assert.equal((await economy.nbu()).usd, 44);
	assert.equal((await economy.privatbank()).usd_sell, 42);
} finally {
	global.fetch = prior;
	fs.rmSync(fxFile, { force: true });
}
console.log(
	"Schemas, state, atomic replacement, expiration, vision retry and source isolation passed",
);
import { execFileSync } from "node:child_process";
const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), "hub-cli-"));
try {
	const run = (flag, offline = "no") =>
		execFileSync(
			process.execPath,
			[
				"--import",
				"./tests/worker-fixture.mjs",
				"services/ukraine-worker/worker.mjs",
				flag,
			],
			{
				stdio: "pipe",
				env: {
					DATA_DIR: outputDir,
					STATE_FILE: path.join(outputDir, "state.json"),
					FUEL_URL: "https://test.example/",
					OPENAI_API_KEY: "test",
					OFFLINE: offline,
				},
			},
		);
	run("--dry-run");
	assert.deepEqual(fs.readdirSync(outputDir), []);
	run("--once");
	const snapshot = () =>
		["threats", "power", "ukraine-pulse"].map((key) =>
			validate(key, read(path.join(outputDir, key + ".json"))),
		);
	const before = snapshot();
	assert.equal(before[0].active_alert_count, 1);
	assert.equal(before[2].fx.nbu.eur, 49);
	run("--once", "yes");
	assert.deepEqual(snapshot(), before);
	console.log("CLI dry run, first ingest and offline recovery passed");
} finally {
	fs.rmSync(outputDir, { recursive: true });
}
