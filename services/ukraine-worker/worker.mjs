import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { setTimeout as sleep } from "node:timers/promises";
import { request, posts, parse, economy } from "./collect.mjs";
import { validate, kyiv } from "./validate.mjs";
import regions from "../../data/regions.json" with { type: "json" };
const env = process.env,
	dir = fileURLToPath(new URL(".", import.meta.url)),
	out = env.DATA_DIR || path.resolve(dir, "../../data"),
	state = env.STATE_FILE || dir + ".state.json",
	dry = process.argv.includes("--dry-run");
const read = (file, fallback) =>
	fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : fallback;
export function atomic(file, data) {
	fs.mkdirSync(path.dirname(file), { recursive: true });
	const tmp = file + "." + process.pid + ".tmp";
	fs.writeFileSync(tmp, JSON.stringify(data), { flush: true });
	fs.renameSync(tmp, file);
}
const fresh = () => ({ regions: {} });
export function apply(data, role, c, p, value) {
	const updated_at = new Date(p.date).toISOString(),
		source = "https://t.me/" + p.id;
	if (role === "threats") {
		for (const r of value.reports) {
			if (c.region && r.region !== c.region) continue;
			if (data.regions[r.region]?.updated_at >= updated_at) continue;
			const active = r.alert_active;
			if (active === (r.threat_level === "none")) continue;
			data.regions[r.region] = {
				alert_active: active,
				threat_level: r.threat_level,
				summary_en: active
					? "Regional warning: " +
						r.threat_level +
						". Follow official instructions."
					: "Regional alert lifted.",
				summary_ua: active
					? "Регіональне попередження. Виконуйте офіційні вказівки."
					: "Відбій тривоги.",
				source,
				vectors: [],
				updated_at,
			};
		}
	} else if (role === "power") {
		if (!c.region) {
			if (!data.updated_at || updated_at > data.updated_at)
				Object.assign(data, value, { updated_at });
		} else if (
			c.operator &&
			value.date === kyiv() &&
			!(data.regions[c.region]?.updated_at >= updated_at)
		)
			data.regions[c.region] = {
				...value,
				operator: c.operator,
				source_url: source,
				updated_at,
			};
	} else {
		if (c.region && c.region !== value.region) return;
		const { region, ...fields } = value;
		data.regions[region] ??= { headlines: [] };
		const bucket = data.regions[region];
		bucket.headlines = [
			{
				...fields,
				id: p.id,
				source_name: "@" + c.channel,
				url: source,
				published_at: updated_at,
			},
			...bucket.headlines.filter((x) => x.id !== p.id),
		]
			.sort((a, b) => b.published_at.localeCompare(a.published_at))
			.slice(0, 30);
	}
}
export function finalize(key, data, now = new Date()) {
	const next = structuredClone(data);
	if (key === "threats") {
		for (const [s, r] of Object.entries(next.regions))
			if (+now - Date.parse(r.updated_at || next.updated_at) > 900000)
				delete next.regions[s];
		const rows = Object.values(next.regions);
		if (!rows.length) return null;
		next.updated_at = rows
			.map((x) => x.updated_at || next.updated_at)
			.sort()
			.at(-1);
		next.active_alert_count = rows.filter((r) => r.alert_active).length;
		next.national_summary =
			"Public alerts in monitored regions only. Check official warnings.";
	}
	if (key === "power" && !next.national_status) return null;
	if (key === "ukraine-pulse") {
		if (!next.fx?.nbu || !next.fx?.privatbank || !next.fuel_avg_uah)
			return null;
		next.updated_at = [
			next.fx.nbu.updated_at,
			next.fx.privatbank.updated_at,
			next.fuel_avg_uah.updated_at,
			...Object.values(next.regions).flatMap((r) =>
				r.headlines.map((h) => h.published_at),
			),
		]
			.sort()
			.at(-1);
	}
	return validate(key, next);
}
async function main() {
	const config = read(env.CHANNELS_FILE || dir + "channels.json", {});
	const cache = read(state, { seen: [], data: {} }),
		seen = new Set(cache.seen),
		data = cache.data;
	const keys = ["threats", "power", "ukraine-pulse"];
	for (const key of keys) {
		const v = read(path.join(out, key + ".json"), null);
		if (v && !v.demo && !data[key]) data[key] = validate(key, v);
		data[key] ??= fresh();
	}
	const pulse = data["ukraine-pulse"];
	const tasks = [];
	if (!env.OPENAI_API_KEY && !env.GEMINI_API_KEY)
		console.warn("No AI credentials. No new Telegram records will be parsed.");
	function add(name, seconds, fn) {
		tasks.push({
			name,
			ms: Math.max(15, Number(seconds) || 60) * 1000,
			fn,
			next: 0,
			errors: 0,
		});
	}
	for (const [role, list] of Object.entries(config))
		for (const c of list) {
			if (
				!/^\w{5,32}$/.test(c.channel) ||
				(c.region && !Object.hasOwn(regions, c.region))
			)
				throw Error("Invalid channel");
			add(role + "/" + c.channel, env.POLL_SECONDS, async () => {
				const html = await (
					await request("https://t.me/s/" + c.channel)
				).text();
				const rows = posts(html, c.channel);
				if (!rows.length) throw Error("Empty channel");
				if (dry) console.log(c.channel, rows.length, "public posts read");
				let failed = false;
				for (const p of rows.slice(-12)) {
					if (
						Date.now() - Date.parse(p.date) >
						(role === "threats" ? 900000 : 86400000)
					)
						continue;
					if (!env.OPENAI_API_KEY && !env.GEMINI_API_KEY) continue;
					const id = createHash("sha256")
						.update(JSON.stringify([role, c, p.id, p.text, !!p.photo]))
						.digest("hex");
					if (seen.has(id)) continue;
					if (seen.size > 5000) seen.delete(seen.values().next().value);
					try {
						const value = await parse(role, c, p);
						if (value) {
							if (role === "power" && c.region && value.date > kyiv()) {
								cache.pending ??= {};
								if (
									!cache.pending[c.region] ||
									Date.parse(cache.pending[c.region].p.date) <
										Date.parse(p.date)
								)
									cache.pending[c.region] = {
										c,
										p: { date: p.date, id: p.id },
										value,
									};
							} else
								apply(
									role === "regional_news" ? pulse : data[role],
									role,
									c,
									p,
									value,
								);
						}
						seen.add(id);
					} catch {
						failed = true;
					}
				}
				if (failed) throw Error("Parser unavailable");
			});
		}
	for (const [name, get] of Object.entries(economy)) {
		add(name, env.ECONOMY_SECONDS || 1800, async () => {
			const v = await get();
			if (dry)
				console.log(
					name,
					"validated",
					name === "fuel"
						? Object.keys(v.regions || {}).length + " regions"
						: "",
				);
			if (name === "fuel") {
				pulse.fuel_avg_uah = v.fuel_avg_uah;
				for (const [k, f] of Object.entries(v.regions || {}))
					if (Object.hasOwn(regions, k)) {
						pulse.regions[k] ??= { headlines: [] };
						pulse.regions[k].fuel_local_uah = f;
					}
			} else {
				pulse.fx ??= {};
				pulse.fx[name] = v;
			}
		});
	}
	do {
		const due = tasks.filter((t) => t.next <= Date.now());
		await Promise.all(
			due.map(async (t) => {
				try {
					await t.fn();
					t.errors = 0;
				} catch {
					t.errors++;
					console.warn(t.name, "unavailable, retaining prior observations");
				}
				t.next = Date.now() + t.ms * 2 ** Math.min(5, t.errors);
			}),
		);
		for (const [key, job] of Object.entries(cache.pending || {})) {
			if (job.value.date <= kyiv()) {
				apply(data.power, "power", job.c, job.p, job.value);
				delete cache.pending[key];
			}
		}
		for (const key of keys) {
			try {
				const result = finalize(key, data[key]);
				if (result && !dry) {
					const target = path.join(out, key + ".json");
					if (
						!fs.existsSync(target) ||
						fs.readFileSync(target, "utf8") !== JSON.stringify(result)
					)
						atomic(target, result);
				}
				if (due.length)
					console.log(
						key,
						result
							? dry
								? "validated"
								: "written"
							: "waiting for required sources",
					);
			} catch {
				console.warn(key, "invalid, file unchanged");
			}
		}
		if (dry || process.argv.includes("--once")) break;
		if (due.length)
			atomic(state, {
				pending: cache.pending,
				data,
				seen: [...seen].slice(-5000),
			});
		await sleep(
			Math.max(1000, Math.min(60000, ...tasks.map((t) => t.next - Date.now()))),
		);
	} while (!dry);
	if (!dry)
		atomic(state, {
			pending: cache.pending,
			data,
			seen: [...seen].slice(-5000),
		});
}
if (import.meta.main) await main();
