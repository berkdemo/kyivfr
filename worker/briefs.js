function cleanEdition(story) {
	if (!story.id?.startsWith("ukraine-daily-")) return story;
	for (const t of Object.values(story.translations || {})) {
		const start = t.body.findIndex((x) =>
			/^##Ukraine[’']s front pages/i.test(x),
		);
		if (start > 0) t.body = t.body.slice(0, start);
	}
	delete story.chartUrl;
	delete story.chart;
	delete story.chartAlt;
	return story;
}
const site = "https://thekyivfrontline.com";
// Indexes 0-2 are kept: their ids already exist. New feeds are appended only.
// Only feeds that were checked to be public RSS are listed; no AI is involved anywhere.
const feeds = [
	["Ukrinform", "https://www.ukrinform.net/rss/block-lastnews"],
	["Ukrainska Pravda", "https://www.pravda.com.ua/eng/rss/"],
	["The Kyiv Frontline", "https://t.me/s/thekyivfrontline"],
	["Ukrinform", "https://www.ukrinform.net/rss/rubric-economy", "Economy"],
	["Ukrinform", "https://www.ukrinform.net/rss/rubric-ato", "War in Ukraine"],
	["Ukrinform", "https://www.ukrinform.net/rss/rubric-polytics", "Diplomacy"],
	["Ukrinform", "https://www.ukrinform.net/rss/rubric-sports", "Sport"],
	["Ukrinform", "https://www.ukrinform.net/rss/rubric-world"],
	["Ukrinform", "https://www.ukrinform.net/rss/rubric-society"],
	["Kyiv Independent", "https://kyivindependent.com/news-archive/rss/"],
	["Al Jazeera", "https://www.aljazeera.com/xml/rss/all.xml"],
	["Ukrainska Pravda UA", "https://www.pravda.com.ua/rss/"],
	["UPL", "https://upl.ua/ua/news", "Sport"],
];
const DAILY_LIMIT = 150,
	PER_RUN = 25;
const hash = (s) => {
	let h = 2166136261;
	for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
	return String(h);
};
const day = (t) =>
	new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
const plain = (s) =>
	s
		.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
		.replace(/<[^>]*>/g, " ")
		.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
		.replace(/&amp;/g, "&")
		.replace(/&quot;/g, '"')
		.replace(/&apos;/g, "'")
		.replace(/&nbsp;/g, " ")
		.replace(/\s+/g, " ")
		.trim();
const norm = (s) =>
	s
		.toLowerCase()
		.replace(/[^\p{L}\d]+/gu, " ")
		.trim();
function desk(s) {
	if (
		/Ukrainian Premier League|Shakhtar|Dynamo Kyiv|Svitolina|Kostyuk|Olympic|football|soccer|tennis|basketball|boxing|UEFA|FIFA|Champions League|Premier League|Formula 1|world cup|УПЛ|олімпійськ|футбол|теніс|баскетбол|бокс/i.test(
			s,
		)
	)
		return "Sport";
	for (const [d, r] of [
		["Energy", /power grid|electric|outage|energy|nuclear plant|енерг/],
		["Black Sea", /black sea|maritime|odesa port|чорн.*мор/],
		["Economy", /econom|budget|trade|export|finance|bank|billion|tax |економ/],
		[
			"Diplomacy",
			/summit|talks|negotiat|diploma|sanctions|ambassador|foreign minister|european union|переговор/,
		],
		["Culture", /museum|music|artist|film|literature|culture|heritage|культур/],
		["Defense", /defen[cs]e|military|task force|nato|оборон/],
		["Kyiv", /kyiv|київ/],
	])
		if (r.test(s.toLowerCase())) return d;
	return /russia|war |strike|attack|occupation|frontline|війни|росі/i.test(s)
		? "War in Ukraine"
		: "Culture";
}
export function parse(xml, index) {
	const [name, feed, forced] = feeds[index],
		out = [];
	function add(title, body, url, date) {
		const ts = Date.parse(date);
		if (
			!Number.isFinite(ts) ||
			!url.startsWith(new URL(feed).origin + "/") ||
			!/^https:\/\/[^\s<>"']+$/.test(url) ||
			title.length < 20 ||
			title.length > 240 ||
			/[<>]/.test(title + body)
		)
			return;
		if (
			/aljazeera|rubric-world/.test(feed) &&
			!/ukrain|kyiv|russia|moscow|nato|european union|black sea|zelensk|putin|football|tennis|olympic|champions league/i.test(
				title + " " + body,
			)
		)
			return;
		if (
			/sponsored|advertorial|casino|subscribe now|реклама|розіграш/i.test(
				title + body,
			)
		)
			return;
		const num =
			index === 1
				? url.split("/").filter(Boolean).pop()
				: index === 0 || index === 2
					? url.match(/\/(\d{3,})(?:[-\/]|$)/)?.[1] || ""
					: [...url.matchAll(/(\d{5,})/g)].at(-1)?.[1] || hash(url);
		const id = "brief-" + index + "-" + num;
		if (!/^brief-\d{1,2}-[0-9]+$/.test(id)) return;
		out.push({
			id,
			name,
			url,
			title,
			ts,
			body,
			desk: forced || desk(title + " " + body),
			key: norm(title),
		});
	}
	if (feed === "https://upl.ua/ua/news") {
		for (const block of xml.split('class="item-news"').slice(1)) {
			const nid = block.match(/data-href="\/ua\/news\/view\/(\d+)"/)?.[1],
				title = plain(
					block.match(/class="news-title">([\s\S]*?)<\/div>/)?.[1] || "",
				),
				d = block.match(/class="date">(\d\d)\.(\d\d)\.(\d{4})/);
			if (!nid || !d || !title) continue;
			const ts = Math.min(Date.now() - 60000, Date.parse(d[3] + "-" + d[2] + "-" + d[1] + "T09:00:00Z"));
			add(title, "Ukrainian Premier League news.", "https://upl.ua/ua/news/view/" + nid, new Date(ts).toISOString());
		}
	} else if (index === 2) {
		for (const part of xml.split('data-post="thekyivfrontline/').slice(1)) {
			const id = part.match(/^\d+/)?.[0],
				text = part.match(
					/class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/,
				)?.[1];
			if (!id || !text) continue;
			const [title, ...rest] = text
				.split(/<br\s*\/?>/i)
				.map(plain)
				.filter(Boolean);
			if (!title || !rest.length || /https?:|t\.me|@[a-z]|підпис/i.test(title))
				continue;
			add(
				title,
				rest
					.filter((x) => !/(https?:|t\.me|@[a-z]|підпис)/i.test(x))
					.join(" ")
					.slice(0, 400),
				"https://t.me/thekyivfrontline/" + id,
				part.match(/datetime="([^"]+)/)?.[1],
			);
		}
	} else
		for (const part of xml.split("<item>").slice(1)) {
			const tag = (k) =>
				plain(part.split("<" + k + ">")[1]?.split("</" + k + ">")[0] || "");
			const body = tag("description") || tag("content:encoded");
			const excerpt = body.match(/^.{30,215}?[.!?](?=\s|$)/u)?.[0] || "";
			if (excerpt) add(tag("title"), excerpt, tag("link"), tag("pubDate"));
		}
	return out.filter((x) => x.body.length >= 20 && norm(x.body) !== x.key);
}
function similar(a, b) {
	const A = new Set(a.split(" ").filter((w) => w.length > 2)),
		B = new Set(b.split(" ").filter((w) => w.length > 2));
	return (
		a === b ||
		[...A].filter((w) => B.has(w)).length >=
			Math.max(4, 0.76 * Math.max(A.size, B.size))
	);
}
async function run(env) {
	const db = env.DB;
	const results = await Promise.all(
		feeds.map(async ([name, url], i) => {
			try {
				const r = await fetch(url, { signal: AbortSignal.timeout(12000) });
				if (!r.ok) return { name, error: r.status };
				const items = parse(await r.text(), i);
				return { name, items };
			} catch (e) {
				return { name, error: e.name };
			}
		}),
	);
	const now = Date.now(),
		today = day(now);
	const { results: old } = await db
		.prepare("SELECT title,day FROM briefs ORDER BY ts DESC LIMIT 800")
		.all();
	const keys = old.map((x) => x.title),
		batch = [];
	const todayCount = old.filter((x) => x.day === today).length;
	// Round-robin over desks so one busy desk cannot use the whole daily budget.
	const byDesk = new Map();
	for (const x of results
		.flatMap((r) => r.items || [])
		.sort((a, b) => b.ts - a.ts))
		byDesk.set(x.desk, [...(byDesk.get(x.desk) || []), x]);
	const queues = [...byDesk.values()],
		ordered = [];
	for (let i = 0; queues.some((q) => i < q.length); i++)
		for (const q of queues) if (i < q.length) ordered.push(q[i]);
	for (const x of ordered) {
		if (batch.length >= Math.min(PER_RUN, DAILY_LIMIT - todayCount)) break;
		if (
			x.ts > now ||
			now - x.ts > 21600000 ||
			keys.some((k) => similar(k, x.key))
		)
			continue;
		keys.push(x.key);
		batch.push(
			db
				.prepare(
					"INSERT OR IGNORE INTO briefs SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM briefs WHERE day=?)<" + DAILY_LIMIT,
				)
				.bind(x.id, x.key, today, x.ts, JSON.stringify(x), today),
		);
	}
	const added = batch.length
		? (await db.batch(batch)).reduce((n, r) => n + r.meta.changes, 0)
		: 0;
	const state = {
		checkedAt: new Date(now).toISOString(),
		day: today,
		added,
		total: todayCount + added,
		sources: results.map((r) => ({
			name: r.name,
			parsed: r.items?.length,
			error: r.error,
		})),
	};
	await db
		.prepare("INSERT OR REPLACE INTO runs VALUES (?,?)")
		.bind(Math.floor(now / 600000) % 144, JSON.stringify(state))
		.run();
	console.log(JSON.stringify(state));
}
function format(x, base) {
	const category = x.desk || desk(x.title + " " + x.body);
	const pics = base.filter(
		(s) => s.desk === category && s.image.startsWith("media/photo-"),
	);
	const p =
		pics[Number(x.id.split("-").pop()) % pics.length] ||
		base.find((s) => s.image.startsWith("media/photo-"));
	const uk = /[іїєґа-я]/i.test(x.title) && x.name === feeds[2][0];
	const t = {
		title: x.title,
		deck: x.body,
		body: [
			x.name +
				" · " +
				new Date(x.ts).toLocaleString(uk ? "uk-UA" : "en-GB", {
					timeZone: "Europe/Kyiv",
					dateStyle: "medium",
					timeStyle: "short",
				}) +
				" · Kyiv",
		],
	};
	return {
		id: x.id,
		publishedAt: new Date(x.ts).toISOString(),
		desk: category,
		war: ["Defense", "War in Ukraine"].includes(category),
		kind: "Brief",
		slot: "latest",
		topic: category,
		image: p.image,
		imageCredit: p.imageCredit,
		alt: p.alt,
		source: { name: x.name, url: x.url },
		translations: uk
			? { uk: t, en: { ...t, topic: category } }
			: { en: t },
	};
}
export async function sportFeed() {
	const sources = [
		"https://upl.ua/ua/news",
		"https://www.ukrinform.net/rss/rubric-sports",
	];
	const lists = await Promise.all(
		sources.map(async (url, i) => {
			try {
				const res = await fetch(url, {
					signal: AbortSignal.timeout(6500),
					cf: { cacheTtl: 600, cacheEverything: true },
				});
				if (!res.ok) return [];
				const doc = await res.text();
				if (i === 0)
					return doc
						.split('class="item-news"')
						.slice(1)
						.flatMap((block) => {
							const id = block.match(
								/data-href="\/ua\/news\/view\/(\d+)"/,
							)?.[1];
							const title = plain(
								block.match(/class="news-title">([\s\S]*?)<\/div>/)?.[1] || "",
							)
								.replace(/&rsquo;/g, "’")
								.replace(/&mdash;/g, "—");
							const d = block.match(/class="date">(\d\d)\.(\d\d)\.(\d{4})/);
							return id && d && title
								? [
										{
											id,
											title,
											date: d[3] + "-" + d[2] + "-" + d[1],
											url: "https://upl.ua/ua/news/view/" + id,
										},
									]
								: [];
						})
						.slice(0, 12);
				return doc
					.split("<item>")
					.slice(1)
					.flatMap((block) => {
						const tag = (k) =>
							plain(
								block.split("<" + k + ">")[1]?.split("</" + k + ">")[0] || "",
							);
						const url = tag("link"),
							title = tag("title"),
							ts = Date.parse(tag("pubDate"));
						return url.startsWith("https://www.ukrinform.net/rubric-sports/") &&
							title &&
							Number.isFinite(ts)
							? [{ title, url, date: day(ts) }]
							: [];
					})
					.slice(0, 12);
			} catch {
				return [];
			}
		}),
	);
	return { league: lists[0], athletes: lists[1] };
}

export default {
	scheduled(event, env, ctx) {
		ctx.waitUntil(run(env));
	},
	async fetch(req, env) {
		const path = new URL(req.url).pathname;
		if (
			path.startsWith("/article/ukraine-daily-") ||
			path.startsWith("/editions/")
		) {
			const upstream = await env.EDITIONS.fetch(
				new Request(site + path + new URL(req.url).search),
			);
			if (!upstream.ok) return upstream;
			if (path.endsWith(".json"))
				return Response.json(cleanEdition(await upstream.json()));
			if (!path.startsWith("/article/")) return upstream;
			const html = (await upstream.text())
				.replace(
					/<h2>Ukraine[’']s front pages[\s\S]*?(?=<\/div><details class="tkfrefs")/i,
					"",
				)
				.replace(/ Ukraine[’']s front pages[^<"]*/g, "");
			return new Response(html, {
				headers: {
					"Content-Type": "text/html;charset=utf-8",
					"Cache-Control": "no-store",
				},
			});
		}
		if (path === "/clock" && req.method === "POST")
			return env.CLOCK.get(env.CLOCK.idFromName("daily")).fetch(
				"https://clock/",
			);
		if (path === "/data/briefs-status.json")
			return Response.json(
				await env.DB.prepare(
					"SELECT state FROM runs ORDER BY json_extract(state,'$.checkedAt') DESC LIMIT 1",
				)
					.first("state")
					.then(JSON.parse),
			);
		if (path === "/data/sport.json")
			return Response.json(await sportFeed(), {
				headers: { "Cache-Control": "public,max-age=300" },
			});
		if (
			path === "/section/sport" ||
			path === "/latest" ||
			path.startsWith("/article/brief-")
		) {
			if (
				path !== "/section/sport" &&
				path !== "/latest" &&
				!(await env.DB.prepare("SELECT id FROM briefs WHERE id=?")
					.bind(path.slice(9))
					.first())
			)
				return new Response("Not found", { status: 404 });
			const home = await fetch(site + "/");
			return new Response(
				(await home.text()).replace(
					"<meta charset=utf-8>",
					'<meta charset=utf-8><base href="/">',
				),
				{
					headers: {
						"Content-Type": "text/html;charset=utf-8",
						"Cache-Control": "no-store",
					},
				},
			);
		}
		if (path !== "/data/stories.json")
			return new Response("Not found", { status: 404 });
		const original = await env.EDITIONS.fetch(new Request(site + path));
		if (!original.ok) return original;
		const base = (await original.json()).map(cleanEdition);
		try {
			const id =
				(req.headers.get("referer") || "").match(
					/\/article\/(brief-\d+-\d+)/,
				)?.[1] || "";
			const { results } = await env.DB.prepare(
				"SELECT data FROM briefs WHERE id IN (SELECT id FROM briefs ORDER BY ts DESC LIMIT 450) OR id=? ORDER BY ts DESC",
			)
				.bind(id)
				.all();
			return Response.json(
				[...results.map((r) => format(JSON.parse(r.data), base)), ...base],
				{ headers: { "Cache-Control": "no-store" } },
			);
		} catch (e) {
			console.error(e.name);
			return Response.json(base);
		}
	},
};

export class NewsClock {
	constructor(ctx, env) {
		this.ctx = ctx;
		this.env = env;
	}
	async fetch() {
		if ((await this.ctx.storage.getAlarm()) === null)
			await this.ctx.storage.setAlarm(Date.now() + 1000);
		return Response.json({
			nextCheck: new Date(await this.ctx.storage.getAlarm()).toISOString(),
		});
	}
	async alarm() {
		await this.ctx.storage.setAlarm(Date.now() + 600000);
		await run(this.env);
	}
}
