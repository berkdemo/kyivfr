// Cloudflare Worker: collects outage schedules every 10 minutes (Cron Trigger), no AI involved,
// and serves them as /data/power.json. Sources: open dataset + Svitlo.live HTML.
import { buildPower } from "../services/ukraine-worker/feed.mjs";
import { DATASET_BASE, DATASET_REGIONS, parseDataset } from "../services/ukraine-worker/outage-data.mjs";
import { dmy, parseSvitloRegion } from "../services/ukraine-worker/svitlo.mjs";

const SVITLO = { "ivano-frankivsk-oblast": "ivano-frankivska-oblast" };
const today = (now) => new Date(now).toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
const get = (url, signal = AbortSignal.timeout(9000)) =>
	fetch(url, { signal, headers: { "User-Agent": "KyivFrontlineBot/1.0 (+https://github.com/berkdemo/kyivfr)" } });

export async function collect(now = Date.now()) {
	const day = today(now);
	const entries = [];
	const errors = [];
	await Promise.all([
		...Object.entries(DATASET_REGIONS).map(async ([file, slug]) => {
			try {
				const r = await get(`${DATASET_BASE}${file}.json`);
				if (!r.ok) throw Error(`HTTP ${r.status}`);
				const p = parseDataset(await r.json());
				if (!p) throw Error("unrecognised data");
				entries.push({ slug, operator: "Regional operator (open dataset outage-data-ua)", source_url: `https://github.com/Baskerville42/outage-data-ua/blob/main/data/${file}.json`, ...p });
			} catch (e) { errors.push(`${slug}: ${e.message}`); }
		}),
		...Object.entries(SVITLO).map(async ([slug, page]) => {
			try {
				const r = await get(`https://svitlo.live/${page}`);
				if (!r.ok) throw Error(`HTTP ${r.status}`);
				const p = parseSvitloRegion(await r.text());
				if (!p?.updated_at) throw Error("unrecognised page");
				const queues = p.days[dmy(day)];
				if (!queues || Object.keys(queues).length !== 12) throw Error("no complete schedule for today");
				entries.push({ slug, operator: "Regional operator (via Svitlo.live)", source_url: `https://svitlo.live/${page}`, date: day, queues, updated_at: p.updated_at });
			} catch (e) { errors.push(`${slug}: ${e.message}`); }
		}),
	]);
	return { power: buildPower(entries, now, day), errors };
}

async function refresh(env) {
	const { power, errors } = await collect();
	if (errors.length) console.warn(JSON.stringify({ errors }));
	if (!Object.keys(power.regions).length) return; // never publish an empty feed over a good one
	await env.POWER.put("power", JSON.stringify(power), { expirationTtl: 6 * 3600 });
}

export default {
	scheduled(_e, env, ctx) { ctx.waitUntil(refresh(env)); },
	async fetch(req, env) {
		const url = new URL(req.url);
		const origin = req.headers.get("Origin");
		const allowed = (env.ALLOWED_ORIGIN || "").split(",").map((x) => x.trim()).filter(Boolean);
		const cors = origin && allowed.includes(origin) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : { Vary: "Origin" };
		if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: { ...cors, "Access-Control-Allow-Methods": "GET" } });
		if (url.pathname !== "/data/power.json" && url.pathname !== "/api/power") return new Response("Not found", { status: 404 });
		let body = await env.POWER.get("power");
		if (!body) { await refresh(env); body = await env.POWER.get("power"); }
		if (!body) return Response.json(null, { headers: { ...cors, "Cache-Control": "no-store" } });
		return new Response(body, { headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "public, max-age=120" } });
	},
};
