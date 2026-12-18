// Pure parser for the server-rendered Svitlo.live oblast pages.
// Fails closed: anything unexpected makes the whole region return null.
import * as cheerio from "cheerio";

const QUEUE = /^[1-6]\.[12]$/;
const hh = (h) => String(h).padStart(2, "0") + ":00";

// Returns 24..48 half-hour slots, or null if the row cannot be trusted.
function rowToSlots(cells) {
	if (cells.length !== 24) return null;
	if (cells.every((c) => c === "noinfo")) return null; // not published
	if (cells.includes("noinfo")) return null; // partial row: do not guess
	const out = [];
	for (let h = 0; h < 24; h++) {
		const c = cells[h];
		const mk = (a, b, state) => [
			{ start: `${hh(h).slice(0, 3)}${a}`, end: b, state },
		];
		const hs = hh(h).slice(0, 2);
		const next = h === 23 ? "24:00" : hh(h + 1);
		if (c === "on") out.push(...mk("00", `${hs}:30`, "on"), ...mk("30", next, "on"));
		else if (c === "off") out.push(...mk("00", `${hs}:30`, "off"), ...mk("30", next, "off"));
		else if (c === "temp") out.push(...mk("00", `${hs}:30`, "possible"), ...mk("30", next, "possible"));
		else if (c === "f5") {
			// Only trusted when followed by an outage hour: first half on, second half off.
			if (cells[h + 1] !== "off") return null;
			out.push(...mk("00", `${hs}:30`, "on"), ...mk("30", next, "off"));
		} else return null;
	}
	return out;
}

/** @returns {{ updated_at: string|null, days: Record<string, Record<string, object[]>> } | null}
 *  days[dd.mm.yyyy][queue] = slots */
export function parseSvitloRegion(html) {
	const $ = cheerio.load(html);
	const days = {};
	let found = 0;
	for (const el of $("div.chergadiv").toArray()) {
		const id = ($(el).attr("id") || "").replace(/^chergra/, "");
		if (!QUEUE.test(id)) return null;
		const tables = $(el).find("table.graph").toArray();
		if (tables.length !== 2) return null;
		for (const t of tables) {
			const rows = $(t).find("tr").toArray();
			if (rows.length !== 2) return null;
			const head = $(rows[0]).find("td").toArray().map((c) => $(c).text().trim());
			const date = head[0];
			if (!/^\d{2}\.\d{2}\.\d{4}$/.test(date)) return null;
			if (head.length !== 25 || head.slice(1).some((x, i) => x !== hh(i))) return null;
			const cells = $(rows[1]).find("td").toArray();
			if ($(cells[0]).text().trim() !== `Черга ${id}`) return null;
			const classes = cells.slice(1).map((c) => ($(c).attr("class") || "").trim());
			const slots = rowToSlots(classes);
			if (!slots) continue; // unpublished or untrusted: simply no data for that day/queue
			days[date] = days[date] || {};
			days[date][id] = slots;
		}
		found++;
	}
	if (found !== 12) return null;
	const stamp = $('meta[name="last-modified"]').attr("content");
	const updated = stamp && !Number.isNaN(Date.parse(stamp)) ? new Date(stamp).toISOString() : null;
	return { updated_at: updated, days };
}

export const dmy = (iso) => iso.split("-").reverse().join(".");
