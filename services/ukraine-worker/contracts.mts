import { z } from "zod";
const obj = z.strictObject,
	text = z.string().trim().min(1).max(600),
	utc = z.iso.datetime(),
	url = z.url({ protocol: /^https$/ }).regex(/^https:\/\//),
	rate = z.number().positive();
const regions = <T extends z.ZodType>(value: T) =>
	z.record(z.string().regex(/^[a-z]+(-[a-z]+)*$/), value);
const header = { updated_at: utc, demo: z.literal(true).optional() };
export const threat = obj({
	alert_active: z.boolean(),
	threat_level: z.enum(["none", "uav", "missile", "ballistic", "combined"]),
	summary_en: text,
	summary_ua: text,
	source: text,
	updated_at: utc.optional(),
	vectors: z.array(
		obj({
			type: z.enum(["uav", "missile", "ballistic", "combined"]),
			direction: z.enum([
				"N",
				"NE",
				"E",
				"SE",
				"S",
				"SW",
				"W",
				"NW",
				"unknown",
			]),
			updated_at: utc,
			expires_at: utc,
		}),
	),
});
const slot = obj({
	start: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
	end: z.string().regex(/^(([01]\d|2[0-3]):[0-5]\d|24:00)$/),
	state: z.enum(["on", "off", "possible"]),
});
export const grid = obj({
	operator: text,
	mode: z.enum(["normal", "scheduled", "emergency"]),
	date: z.iso.date(),
	queues: z.record(
		z.string().regex(/^[1-6]\.[12]$/),
		z.union([z.array(slot).length(24), z.array(slot).length(48)]),
	),
	source_url: url,
	updated_at: utc,
});
export const fuel = obj({
	a95_plus: rate,
	a95: rate,
	diesel: rate,
	lpg: rate,
	updated_at: utc,
});
export const story = obj({
	id: text,
	title_en: text,
	title_ua: text,
	summary_en: text,
	category: text,
	published_at: utc,
	source_name: text,
	url,
});
export const nbu = obj({ usd: rate, eur: rate, updated_at: utc }),
	privatbank = obj({
		usd_buy: rate,
		usd_sell: rate,
		eur_buy: rate,
		eur_sell: rate,
		updated_at: utc,
	});
export const national = obj({
	national_status: z.enum(["normal", "scheduled_outages", "emergency_outages"]),
	national_note_en: text,
	national_note_ua: text,
});
export const feeds = {
	threats: obj({
		...header,
		active_alert_count: z.number().int().nonnegative(),
		national_summary: text,
		regions: regions(threat),
	}),
	power: obj({ ...header, ...national.shape, regions: regions(grid) }),
	"ukraine-pulse": obj({
		...header,
		fx: obj({ nbu, privatbank }),
		fuel_avg_uah: fuel,
		regions: regions(
			obj({ fuel_local_uah: fuel.optional(), headlines: z.array(story) }),
		),
	}),
};
export interface Threats extends z.infer<typeof feeds.threats> {}
export interface Power extends z.infer<typeof feeds.power> {}
export interface UkrainePulse
	extends z.infer<(typeof feeds)["ukraine-pulse"]> {}
