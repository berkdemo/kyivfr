// Turns public Telegram posts into ESTIMATED threat markers. Pure functions, no I/O.
// Conservative by design: ambiguous text yields nothing. Positions are place/oblast centres,
// never exact aircraft positions. Used by worker/threat-scan.js and tests.
import oblastCentre from "../../data/geo/oblast-centres.json" with { type: "json" };
import places from "../../data/geo/ua-places.json" with { type: "json" };
import raions from "../../data/geo/ua-raions.json" with { type: "json" };

const KINDS = [
	["ballistic", /баліст|кинджал|іскандер|циркон|(?<!\p{L})бр(?!\p{L})/u],
	["cruise_missile", /крилат|калібр|х-?101|х-?555|ракет/],
	["kab", /(?<!\p{L})каб/u],
	["recon_uav", /розвід/],
	["shahed", /шахед|бпла|безпілот|дрон|герань|реактивн/],
];
const CANCEL = /відбій|знищен|збит|навчан|скасован|імітаці|не підтвер|мінус/;
// Aftermath and daily-summary posts from officials describe past attacks, not live threats.
const SUMMARY = /протягом (?:доби|дня|ночі)|за (?:минулу )?добу|минулої доби|внаслідок|постраждал|загинул|поранен|пошкоджен|зруйнован|ліквідац|наслідк/;
// Never place a marker from a line about our air defence, our aircraft or a hit/explosion (Ukrainian and Russian wording).
const SENSITIVE = /(?<!\p{L})(?:ппо|пво)(?!\p{L})|протиповітрян|противовоздушн|зенітн|зенитн|влучан|попадан|приліт|прильот|прил[её]т|вибух|взрыв|сбит|перехоп|перехват|наш\p{L}{1,3} (?:авіац|авиац|літак|самол|вертол|гелік)/u;
const HEAD = /(?:курс(?:ом|у)?|рухається|летить|лети[тм]ь?|напрям(?:ку|ок)|в бік|у бік|→)\s*(?:на|до)?\s*/u;

// stems for oblast mentions (lower case): "харківщин", "харківськ", ...
const OBLAST_STEMS = {
	"Вінницька область": ["вінниччин", "вінницьк"], "Волинська область": ["волин"],
	"Дніпропетровська область": ["дніпропетровщин", "дніпропетровськ"], "Донецька область": ["донеччин", "донецьк"],
	"Житомирська область": ["житомирщин", "житомирськ"], "Закарпатська область": ["закарпатт", "закарпатськ"],
	"Запорізька область": ["запорізьк"], "Івано-Франківська область": ["прикарпатт", "івано-франківщин", "івано-франківськ"],
	"Київська область": ["київщин", "київськ"], "Кіровоградська область": ["кіровоградщин", "кіровоградськ"],
	"Луганська область": ["луганщин", "луганськ"], "Львівська область": ["львівщин", "львівськ"],
	"Миколаївська область": ["миколаївщин", "миколаївськ"], "Одеська область": ["одещин", "одеськ"],
	"Полтавська область": ["полтавщин", "полтавськ"], "Рівненська область": ["рівненщин", "рівненськ"],
	"Сумська область": ["сумщин", "сумськ"], "Тернопільська область": ["тернопільщин", "тернопільськ"],
	"Харківська область": ["харківщин", "харківськ"], "Херсонська область": ["херсонщин", "херсонськ"],
	"Хмельницька область": ["хмельниччин", "хмельницьк"], "Черкаська область": ["черкащин", "черкаськ"],
	"Чернівецька область": ["буковин", "чернівецьк"], "Чернігівська область": ["чернігівщин", "чернігівськ"],
};

// Short city names need explicit case forms; longer ones match by stem.
const FORMS = {
	Київ: ["київ", "києв", "києві"], Суми: ["суми", "сум", "сумах", "сумам"], Львів: ["львів", "львов"],
	Рівне: ["рівне", "рівного", "рівному"], Умань: ["умань", "умані", "умані"], Одеса: ["одеса", "одеси", "одесу", "одесі"],
	Харків: ["харків", "харкова", "харкову", "харкові"], Дніпро: ["дніпро", "дніпра", "дніпру", "дніпрі"],
	Полтава: ["полтава", "полтави", "полтаву", "полтаві"], Чернігів: ["чернігів", "чернігова", "чернігову", "чернігові"],
	Миколаїв: ["миколаїв", "миколаєва", "миколаєву", "миколаєві"], Херсон: ["херсон", "херсона", "херсону", "херсоні"],
	Запоріжжя: ["запоріжжя", "запоріжжі", "запоріжжю"], Житомир: ["житомир", "житомира", "житомиру", "житомирі"],
	Вінниця: ["вінниця", "вінниці", "вінницю"], Черкаси: ["черкаси", "черкас", "черкасах", "черкасам"],
	Чернівці: ["чернівці", "чернівців", "чернівцях"], Тернопіль: ["тернопіль", "тернополя", "тернополю", "тернополі"],
	Луцьк: ["луцьк", "луцька", "луцьку", "луцьку"], Ужгород: ["ужгород", "ужгорода", "ужгороду", "ужгороді"],
	Кропивницький: ["кропивницький", "кропивницького", "кропивницькому", "кропивницькім"],
	"Кривий Ріг": ["кривий ріг", "кривого рогу", "кривому розі", "кривий рог"], Хмельницький: ["хмельницький", "хмельницького", "хмельницькому"],
	Краматорськ: ["краматорськ", "краматорська", "краматорську"],
};

const esc = (s) => s.replace(/[.*+?^$\{\}()|[\]\\]/g, "\\$&");
const word = (alts) => new RegExp(`(?<![\\p{L}-])(?:${alts.map(esc).join("|")})(?![\\p{L}-])`, "gu");
const placeIndex = [];
const seen = new Map();
for (const p of places) if (p.uk) seen.set(p.uk, (seen.get(p.uk) || 0) + 1);
for (const p of places) {
	if (!p.uk || seen.get(p.uk) !== 1) continue; // ambiguous names are skipped
	const base = p.uk.toLowerCase().replace(/[’']/g, "'");
	const forms = FORMS[p.uk] || (base.length >= 6 ? [base, base.replace(/[аяоеьиіуюй]$/, "")] : [base]);
	const stemmed = !FORMS[p.uk] && base.length >= 6;
	placeIndex.push({ name: p.uk, lonlat: p.coordinates, re: stemmed ? new RegExp(`(?<![\\p{L}-])${esc(forms[1])}[\\p{L}]{0,3}(?![\\p{L}-])`, "gu") : word(forms), kind: "place" });
}
// Districts: "Вишгородський район" -> district centre (needs the word "район" so a town is never mistaken for it).
for (const r of raions) {
	const stem = r.uk.toLowerCase().replace(/ район$/, "").replace(/ий$/, "");
	if (stem.length < 4) continue;
	placeIndex.push({ name: r.uk, lonlat: r.coordinates, re: new RegExp(`(?<![\\p{L}-])${esc(stem)}[\\p{L}]{1,3}\\s+район[\\p{L}]{0,3}(?![\\p{L}-])`, "gu"), kind: "place" });
}
for (const [name, stems] of Object.entries(OBLAST_STEMS)) {
	if (!oblastCentre[name]) continue;
	placeIndex.push({ name: name.replace(" область", " обл."), lonlat: oblastCentre[name], re: new RegExp(`(?<![\\p{L}-])(?:${stems.map(esc).join("|")})[\\p{L}]{0,4}(?![\\p{L}-])`, "gu"), kind: "oblast" });
}

// Centre of these oblasts is a frontline/occupied area: drawing a drone there would be fiction.
const NO_CENTRE = new Set(["Донецька обл.", "Луганська обл.", "Автономна Республіка Крим обл.", "Крим обл."]);
function mentions(text) {
	const out = [];
	for (const e of placeIndex)
		for (const m of text.matchAll(e.re)) out.push({ at: m.index, end: m.index + m[0].length, e });
	// city beats oblast when they overlap; earliest first
	out.sort((a, b) => a.at - b.at || (a.e.kind === "place" ? -1 : 1));
	return out.filter((m, i, a) => !a.slice(0, i).some((x) => x.at < m.end && m.at < x.end));
}
export function bearing([lon, lat], [x, y]) {
	const d = ((x - lon) * Math.PI) / 180, p = (lat * Math.PI) / 180, q = (y * Math.PI) / 180;
	return Math.round((Math.atan2(Math.sin(d) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(d)) * 180) / Math.PI + 360) % 360;
}
const kindOf = (s) => {
	const k = KINDS.filter(([, re]) => re.test(s)).map(([n]) => n);
	if (k.includes("recon_uav")) return k.filter((x) => x !== "shahed").length === 1 ? "recon_uav" : null;
	if (k.includes("ballistic") && k.includes("cruise_missile")) return null; // mixed: skip
	return k.length === 1 ? k[0] : null;
};

/** One post -> 0..n estimated observations (one per line/sentence that is unambiguous). */
export function parseThreats(rawText, source, mid, reportedAt, ttlMs = 25 * 60000) {
	const text = String(rawText || "").toLowerCase().replace(/[’']/g, "'");
	if (CANCEL.test(text) || SUMMARY.test(text)) return [];
	const out = [];
	const lines = text.split(/\n+|(?<=[.!])\s+/).filter((l) => l.trim().length > 5);
	const postKind = lines.length <= 4 ? kindOf(text) : null;
	lines.forEach((line, i) => {
		if (SENSITIVE.test(line)) return;
		const kind = kindOf(line) || (KINDS.some(([, re]) => re.test(line)) ? null : postKind);
		if (!kind) return;
		const ms = mentions(line);
		if (!ms.length) return;
		const dir = line.match(HEAD);
		const cut = dir ? dir.index : -1;
		// bare "на <місто>" in the accusative (not -і/-ї/-ах) means "heading to", not "located at"
		const isDest = (m) => cut >= 0 ? m.at >= cut : /(?<!\p{L})на\s+$/u.test(line.slice(0, m.at)) && !/(і|ї|ах|ях)$/.test(line.slice(m.at, m.end));
		const from = ms.find((m) => !isDest(m) && !NO_CENTRE.has(m.e.name));
		if (!from) return; // destination only, or an oblast whose centre sits on the front line
		const to = ms.find((m) => isDest(m) && m.at > from.at);
		const [lon, lat] = from.e.lonlat;
		out.push({
			id: `${source.slice(1)}-${mid}-${i}`,
			type: kind,
			lon, lat,
			bearing: to && to.e !== from.e ? bearing(from.e.lonlat, to.e.lonlat) : null,
			location: from.e.name + (to && to.e !== from.e ? ` → ${to.e.name}` : ""),
			source,
			reportedAt: new Date(reportedAt).toISOString(),
			expiresAt: new Date(reportedAt + ttlMs).toISOString(),
		});
	});
	return out;
}

/** Parse the public t.me/s/<channel> page. Returns [{id, text, date}] newest last. */
export function parseChannelPage(html, channel) {
	const rows = [];
	for (const part of html.split(/data-post="/i).slice(1)) {
		const post = part.split('"')[0];
		const [name, id] = post.split("/");
		if (name?.toLowerCase() !== channel.toLowerCase() || !/^\d+$/.test(id)) continue;
		const body = part.match(/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/)?.[1];
		const time = Date.parse(part.match(/<time[^>]+datetime="([^"]+)"/)?.[1]);
		if (!body || !Number.isFinite(time)) continue;
		const text = body.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]*>/g, " ")
			.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&nbsp;/g, " ")
			.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/[ \t]+/g, " ").replace(/ *\n */g, "\n").trim();
		rows.push({ id, text, time });
	}
	return rows;
}

/** Same type + same place = one marker (newest wins); counts how many different channels reported it. */
export function dedupe(list) {
	const best = new Map();
	for (const x of list) {
		const k = `${x.type}|${x.location}`;
		const o = best.get(k);
		const sources = new Set([...(o?.sources || []), ...(x.sources || [x.source])]);
		const newest = !o || Date.parse(x.reportedAt) > Date.parse(o.reportedAt) ? x : o;
		const firstSeenAt = new Date(Math.min(...[o?.firstSeenAt, x.firstSeenAt, x.reportedAt].filter(Boolean).map(Date.parse))).toISOString();
		best.set(k, { ...newest, sources: [...sources], confirmations: sources.size, firstSeenAt });
	}
	return [...best.values()].sort((a, b) => Date.parse(b.reportedAt) - Date.parse(a.reportedAt));
}
