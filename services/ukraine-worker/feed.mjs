// Builds and validates data/power.json from adapter results. No Node-only imports (runs in a Worker).
import regionList from "../../data/regions.json" with { type: "json" };
import { feeds } from "./contracts.mts";

const hasOff = (q) => Object.values(q).some((a) => a.some((s) => s.state !== "on"));
function timeline(queues) {
	for (const a of Object.values(queues)) {
		const step = 1440 / a.length;
		const f = (i) => `${String(Math.floor(i / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`;
		if (a.some((s, i) => s.start !== f(i * step) || s.end !== f((i + 1) * step))) throw Error("Non-contiguous schedule");
	}
}

/** entries: [{slug, operator, date, queues, source_url, updated_at}] — only entries for `today` are kept. */
export function buildPower(entries, now, today) {
	const regions = {};
	for (const e of entries) {
		if (e.date !== today || !Object.keys(e.queues).length) continue;
		regions[e.slug] = {
			operator: e.operator,
			mode: hasOff(e.queues) ? "scheduled" : "normal",
			date: e.date,
			queues: e.queues,
			source_url: e.source_url,
			updated_at: e.updated_at,
		};
	}
	const n = Object.keys(regions).length;
	const any = Object.values(regions).some((r) => r.mode === "scheduled");
	return validatePower({
		updated_at: new Date(now).toISOString(),
		national_status: any ? "scheduled_outages" : "normal",
		national_note_en: any
			? `Scheduled outages are published in ${n} tracked region${n === 1 ? "" : "s"}. Other regions are not covered here yet.`
			: `No scheduled outages published for the ${n} region${n === 1 ? "" : "s"} tracked here. This is not a nationwide all-clear.`,
		national_note_ua: any
			? `Графіки відключень опубліковані для відстежуваних областей: ${n}. Інші області тут ще не охоплені.`
			: `Для ${n} відстежуваних областей графіки відключень не опубліковані. Це не загальнонаціональний відбій.`,
		regions,
	});
}

export function validatePower(input) {
	const data = feeds.power.parse(input);
	for (const [slug, r] of Object.entries(data.regions)) {
		if (!Object.hasOwn(regionList, slug)) throw Error("Unknown region");
		timeline(r.queues);
		if (r.mode === "scheduled" && !Object.keys(r.queues).length) throw Error("Empty schedule");
	}
	return data;
}
