import fs from "node:fs";
import { kyiv, validate } from "./validate.mjs";
import cities from "../../data/regions.json" with { type: "json" };
const now = new Date(),
	updated_at = now.toISOString(),
	date = kyiv(now),
	header = { demo: true, updated_at, regions: {} };
const t = structuredClone(header),
	p = structuredClone(header),
	u = structuredClone(header);
Object.assign(t, {
	active_alert_count: 2,
	national_summary: "Simulation only. Two sample regions on alert.",
});
Object.assign(p, {
	national_status: "scheduled_outages",
	national_note_en: "Sample rotation",
	national_note_ua: "Приклад графіка",
});
Object.assign(u, {
	fx: {
		nbu: { usd: 42.18, eur: 48.26, updated_at },
		privatbank: {
			usd_buy: 41.9,
			usd_sell: 42.5,
			eur_buy: 48,
			eur_sell: 48.7,
			updated_at,
		},
	},
	fuel_avg_uah: {
		a95_plus: 63,
		a95: 59.7,
		diesel: 56.1,
		lpg: 34.5,
		updated_at,
	},
});
const fmt = (m) =>
	String(Math.floor(m / 60)).padStart(2, "0") + ":" + (m % 60 ? "30" : "00");
for (const [i, [slug, [en, ua]]] of Object.entries(cities).entries()) {
	const active = [3, 8].includes(i);
	t.regions[slug] = {
		alert_active: active,
		threat_level: active ? "uav" : "none",
		summary_en: active
			? "Simulated regional UAV warning."
			: "No alert in this simulation.",
		summary_ua: active
			? "Умовна загроза БпЛА."
			: "У цій симуляції тривоги немає.",
		vectors: active
			? [
					{
						type: "uav",
						direction: "unknown",
						updated_at,
						expires_at: new Date(+now + 900000).toISOString(),
					},
				]
			: [],
		source: "Demo",
	};
	if (i < 7) {
		const queues = {};
		if (i !== 2)
			for (let j = 0; j < 12; j++) {
				const off = (28 + j * 3) % 41;
				queues[Math.floor(j / 2 + 1) + "." + ((j % 2) + 1)] = Array.from(
					{ length: 48 },
					(_, k) => ({
						start: fmt(k * 30),
						end: fmt((k + 1) * 30),
						state:
							k >= off && k < off + 7
								? "off"
								: k === off + 7
									? "possible"
									: "on",
					}),
				);
			}
		p.regions[slug] = {
			operator: [
				"DTEK Kyiv",
				"Lvivoblenergo",
				"DTEK Odesa",
				"Kharkivoblenergo",
				"DTEK Dnipro",
				"Zaporizhzhiaoblenergo",
				"Prykarpattiaoblenergo",
			][i],
			mode: i === 2 ? "emergency" : "scheduled",
			date,
			queues,
			source_url: "https://ua.energy/",
			updated_at,
		};
	}
	const title = [
		"Library extends weekend hours",
		"New tram timetable published",
		"Museum adds guided tours",
	][i % 3];
	u.regions[slug] = {
		headlines: [
			{
				id: slug + "-sample",
				title_en: en + " · " + title,
				title_ua:
					ua +
					" · " +
					[
						"Бібліотека подовжує роботу у вихідні",
						"Оновлено розклад трамваїв",
						"Музей додає екскурсії",
					][i % 3],
				summary_en: "Illustrative regional bulletin.",
				category: "Demo",
				published_at: new Date(+now - i * 60000).toISOString(),
				source_name: "Demo",
				url: "https://example.org/",
			},
		],
	};
}
u.regions.kyiv.fuel_local_uah = { ...u.fuel_avg_uah, a95: 60.25 };
for (const [k, v] of Object.entries({
	power: p,
	threats: t,
	"ukraine-pulse": u,
})) {
	const file = new URL("../../data/" + k + ".json", import.meta.url);
	if (fs.existsSync(file) && !JSON.parse(fs.readFileSync(file)).demo)
		throw Error("Refusing to overwrite live data");
	fs.writeFileSync(file, JSON.stringify(validate(k, v)));
}
