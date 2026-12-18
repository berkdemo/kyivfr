import { feeds } from "./contracts.mts";
import regions from "../../data/regions.json" with { type: "json" };
import fs from "node:fs";
import { z } from "zod";
export const kyiv = (date = new Date()) =>
	date.toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
export function timeline(queues) {
	for (const a of Object.values(queues)) {
		const step = 1440 / a.length;
		const fmt = (i) =>
			String(Math.floor(i / 60)).padStart(2, "0") +
			":" +
			String(i % 60).padStart(2, "0");
		if (
			a.some(
				(s, i) => s.start !== fmt(i * step) || s.end !== fmt((i + 1) * step),
			)
		)
			throw Error("Non-contiguous schedule");
	}
}
export function validate(key, input) {
	const data = feeds[key].parse(input);
	for (const [slug, r] of Object.entries(data.regions)) {
		if (!Object.hasOwn(regions, slug)) throw Error("Unknown region");
		if (key === "power") {
			timeline(r.queues);
			if (r.mode === "scheduled" && !Object.keys(r.queues).length)
				throw Error("Empty schedule");
		}
		if (
			key === "threats" &&
			r.vectors.some(
				(v) => Date.parse(v.expires_at) <= Date.parse(v.updated_at),
			)
		)
			throw Error("Expired vector");
	}
	if (
		key === "threats" &&
		data.active_alert_count !==
			Object.values(data.regions).filter((r) => r.alert_active).length
	)
		throw Error("Alert count mismatch");
	return data;
}
if (import.meta.main)
	for (const [key, schema] of Object.entries(feeds)) {
		const json = z.toJSONSchema(schema, { target: "draft-7" });
		fs.writeFileSync(
			new URL("schemas/" + key + ".schema.json", import.meta.url),
			JSON.stringify(json, null, 2) + "\n",
		);
	}
