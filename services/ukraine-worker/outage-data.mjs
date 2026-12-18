// Adapter for the open dataset Baskerville42/outage-data-ua (MIT).
// Only regions whose groups are exactly GPV1.1..GPV6.2 fit the site contract.
export const DATASET_BASE = "https://raw.githubusercontent.com/Baskerville42/outage-data-ua/main/data/";
export const DATASET_REGIONS = { "kyiv-region": "kyiv-oblast", odesa: "odesa-oblast", poltava: "poltava-oblast" };
const GROUPS = ["1.1", "1.2", "2.1", "2.2", "3.1", "3.2", "4.1", "4.2", "5.1", "5.2", "6.1", "6.2"];
const kyivDate = (ms) => new Date(ms).toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
const t = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
// yes=on, no=off, first/second = outage in that half hour, mfirst/msecond = possible in that half.
const HALVES = {
	yes: ["on", "on"], no: ["off", "off"],
	first: ["off", "on"], second: ["on", "off"],
	mfirst: ["possible", "on"], msecond: ["on", "possible"],
};

/** @returns {{date:string, updated_at:string, queues:Record<string,object[]>}|null} today's schedule or null */
export function parseDataset(json) {
	const f = json?.fact;
	if (!f?.data || !Number.isFinite(f.today)) return null;
	const day = f.data[String(f.today)];
	if (!day) return null;
	const keys = Object.keys(day).sort();
	if (keys.join() !== GROUPS.map((g) => `GPV${g}`).sort().join()) return null;
	const queues = {};
	for (const g of GROUPS) {
		const hours = day[`GPV${g}`];
		const slots = [];
		for (let h = 1; h <= 24; h++) {
			const half = HALVES[hours?.[h]];
			if (!half) return null; // unknown value: fail closed
			for (let i = 0; i < 2; i++) {
				const s = (h - 1) * 60 + i * 30;
				slots.push({ start: t(s), end: s + 30 === 1440 ? "24:00" : t(s + 30), state: half[i] });
			}
		}
		queues[g] = slots;
	}
	const stamp = Date.parse(json.lastUpdated);
	if (!Number.isFinite(stamp)) return null;
	const date = kyivDate(f.today * 1000 + 3600e3 * 3);
	return { date, updated_at: new Date(stamp).toISOString(), queues };
}
