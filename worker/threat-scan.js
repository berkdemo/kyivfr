// Cloudflare Worker: every 5 minutes read the PUBLIC web pages of Telegram channels (t.me/s/<channel>),
// turn explicit place/oblast mentions into ESTIMATED markers and serve them at /api/threats.
// No Telegram login, no VPS, no AI. Monitor only channels you may republish from.
import { dedupe, parseChannelPage, parseThreats } from "../services/radar/threat-parser.mjs";
import { validate } from "./radar-proxy.js";

const WINDOW = 25 * 60000;
const channelsOf = (env) => (env.THREAT_CHANNELS || "kpszsu").split(",").map((x) => x.trim().replace(/^@/, "")).filter((x) => /^[A-Za-z0-9_]{5,32}$/.test(x));

export async function scan(env, now = Date.now()) {
	const found = [];
	const status = {};
	await Promise.all(channelsOf(env).map(async (ch) => {
		try {
			const r = await fetch(`https://t.me/s/${ch}`, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "KyivFrontlineRadar/1.0" } });
			if (!r.ok) throw Error(`HTTP ${r.status}`);
			const rows = parseChannelPage(await r.text(), ch);
			if (!rows.length) throw Error("no posts parsed");
			let n = 0;
			for (const p of rows) {
				if (p.time > now + 30000 || now - p.time > WINDOW) continue;
				for (const o of parseThreats(p.text, "@" + ch, p.id, p.time, WINDOW)) {
					try { found.push(validate(o, now)); n++; } catch {}
				}
			}
			status[ch] = n;
		} catch (e) { status[ch] = e.message; }
	}));
	return { found, status };
}

async function refresh(env) {
	const now = Date.now();
	const { found, status } = await scan(env, now);
	if (!Object.values(status).some((v) => typeof v === "number")) { console.warn(JSON.stringify(status)); return; } // all sources failed: do not refresh the heartbeat
	// One KV write per run (free tier: 1000 writes a day): list and heartbeat share one key.
	const old = ((await env.THREATS.get("state", "json")) || {}).threats || [];
	const list = dedupe([...old.filter((x) => Date.parse(x.expiresAt) > now), ...found]).slice(0, 100);
	await env.THREATS.put("state", JSON.stringify({ scannedAt: now, threats: list }), { expirationTtl: 1800 });
	console.log(JSON.stringify({ status, active: list.length }));
}

export default {
	scheduled(_e, env, ctx) { ctx.waitUntil(refresh(env)); },
	async fetch(req, env) {
		const url = new URL(req.url);
		const origin = req.headers.get("Origin");
		const allowed = (env.ALLOWED_ORIGIN || "").split(",").map((x) => x.trim()).filter(Boolean);
		const h = { "Cache-Control": "no-store", Vary: "Origin", ...(origin && allowed.includes(origin) ? { "Access-Control-Allow-Origin": origin } : {}) };
		if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
		if (req.method !== "GET" || url.pathname !== "/api/threats") return Response.json({ error: "not found" }, { status: 404, headers: h });
		const state = (await env.THREATS.get("state", "json")) || {};
		const at = Number(state.scannedAt);
		if (!at || Date.now() - at > 660000) return Response.json({ error: "scanner offline" }, { status: 503, headers: h });
		const now = Date.now();
		const threats = (state.threats || []).filter((x) => Date.parse(x.expiresAt) > now);
		// updatedAt is the time of this answer: the radar rejects anything older than 90 s, and the cron runs every 5 min.
		return Response.json({ updatedAt: new Date(now).toISOString(), scannedAt: new Date(at).toISOString(), estimated: true, threats }, { headers: h });
	},
};
