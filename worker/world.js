// World news for the app. A cron collects it every 15 minutes, phones read the stored copy.
// Events: Wikipedia's Current events portal (CC BY-SA 4.0). Articles: Global Voices (CC BY 3.0),
// title and summary only, because photos there have other licences.
const FEED = "https://globalvoices.org/feed/";
const DAY = 86400000;
const AGENT = { headers: { "User-Agent": "WorldNewsReader/1.0" } };

const ENTITIES = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", hellip: "…" };
const decode = (s) =>
  s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (all, dec, hex, name) => {
    if (name) return ENTITIES[name] ?? all;
    const code = dec ? Number(dec) : Number.parseInt(hex, 16);
    return code <= 0x10ffff ? String.fromCodePoint(code) : "";
  });

/** Wiki markup to plain text. */
function plain(wiki) {
  let s = wiki;
  for (let before = ""; before !== s; ) {
    before = s;
    s = s
      .replace(/\{\{(?:nowrap|lang\|[\w-]+)\|([^{}|]*)\}\}/gi, "$1")
      .replace(/\{\{[^{}]*\}\}/g, "")
      .replace(/\[\[(?:File|Image|Category):[^[\]]*\]\]/gi, "")
      .replace(/\[\[(?:[^[\]|]*\|)?([^[\]|]*)\]\]/g, "$1");
  }
  return decode(s.replace(/<[^>]*>/g, "").replace(/'{2,}/g, ""))
    .replace(/\s+/g, " ")
    .replace(/ ([.,;:])/g, "$1")
    .trim();
}

/** The sourced events on one day's page. */
export function parseDay(wiki, date) {
  const items = [];
  let desk = "";
  let topics = [];
  const text = wiki.replace(/<!--[\s\S]*?-->/g, "").replace(/<ref[^>]*\/>|<ref[\s\S]*?<\/ref>/g, "");
  for (const line of text.split("\n")) {
    // Editors sometimes leave the closing quotes out.
    const heading = line.match(/^(?:'''(.+?)(?:''')?|;(.+))\s*$/);
    if (heading) {
      desk = plain(heading[1] ?? heading[2]);
      topics = [];
      continue;
    }
    const [, stars, rest] = line.match(/^(\*+)\s*(.+)$/) ?? [];
    if (!stars) continue;
    const links = [];
    const body = plain(
      rest.replace(/(?<!\[)\[(https?:\/\/[^\s\]]+)\s*((?:\[\[[^\]]*\]\]|[^\]])*)\]/g, (_, url, label) => {
        const name = plain(label).replace(/^\(|\)$/g, "").trim();
        if (url.startsWith("https:")) links.push({ name: name || new URL(url).hostname.replace(/^www\./, ""), url });
        return "";
      }),
    );
    topics.length = Math.min(topics.length, stars.length - 1);
    if (!links.length) topics[stars.length - 1] = body;
    else if (body) items.push({ date, desk, topic: topics.findLast(Boolean) ?? "", text: body, links });
  }
  return items;
}

/** Newest first. */
export function parseFeed(xml) {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const get = (tag) => {
      const raw = item.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`))?.[1] ?? "";
      return decode(raw.replace(/^\s*<!\[CDATA\[|\]\]>\s*$/g, "").replace(/<[^>]*>/g, "")).trim();
    };
    const at = Date.parse(get("pubDate"));
    const url = get("link");
    if (!at || !url.startsWith("https://globalvoices.org/") || !get("title")) return [];
    return [{ title: get("title"), deck: get("description"), author: get("dc:creator"), url, at }];
  });
}

/**
 * Anyone can edit Wikipedia, so a text is shown only once it has survived from one collection to the next.
 * While an edit waits, the text shown before stays.
 */
export function settle(found, shown, seen) {
  const known = new Set(seen);
  const old = new Map(shown.map((i) => [i.date + i.links[0].url, i]));
  const out = found.flatMap((i) => (known.has(i.text) ? [i] : (old.get(i.date + i.links[0].url) ?? [])));
  return [...new Map(out.map((i) => [i.date + i.text, i])).values()];
}

async function fetchEvents(now) {
  const days = [0, 1, 2].map((n) => new Date(now - n * DAY));
  const titles = days.map((d) => {
    const month = d.toLocaleString("en-US", { month: "long", timeZone: "UTC" });
    return `Portal:Current events/${d.getUTCFullYear()} ${month} ${d.getUTCDate()}`;
  });
  const query = new URLSearchParams({
    action: "query",
    prop: "revisions",
    rvprop: "content",
    rvslots: "main",
    format: "json",
    formatversion: "2",
    titles: titles.join("|"),
  });
  const res = await fetch("https://en.wikipedia.org/w/api.php?" + query, { ...AGENT, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error("Wikipedia answered " + res.status);
  const pages = (await res.json()).query?.pages ?? [];
  const found = titles.flatMap((title, i) => {
    const wiki = pages.find((p) => p.title === title)?.revisions?.[0]?.slots.main.content ?? "";
    return parseDay(wiki, days[i].toISOString().slice(0, 10));
  });
  if (!found.length) throw new Error("No events found on Wikipedia");
  return found;
}

async function fetchArticles() {
  const res = await fetch(FEED, { ...AGENT, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error("Global Voices answered " + res.status);
  const found = parseFeed(await res.text());
  if (!found.length) throw new Error("No articles found on Global Voices");
  return found.slice(0, 10);
}

/** One failing source leaves its last good copy in place. */
export async function collect(env, now) {
  const old = (await env.NEWS.get("world", "json")) ?? { events: [], articles: [], seen: [], eventsAt: 0, articlesAt: 0 };
  const [events, articles] = await Promise.allSettled([fetchEvents(now), fetchArticles()]);
  const next = { ...old };
  if (events.status === "fulfilled") {
    next.events = settle(events.value, old.events, old.seen);
    next.seen = events.value.map((i) => i.text);
    next.eventsAt = now;
  }
  if (articles.status === "fulfilled") {
    next.articles = articles.value;
    next.articlesAt = now;
  }
  await env.NEWS.put("world", JSON.stringify(next));
  const errors = [events, articles].filter((r) => r.status === "rejected").map((r) => r.reason.message);
  if (errors.length) throw new Error(errors.join("; "));
}

export default {
  async fetch(req, env) {
    if (new URL(req.url).pathname !== "/" || req.method !== "GET")
      return Response.json({ error: "not found" }, { status: 404 });
    const world = await env.NEWS.get("world", "json");
    if (!world?.events.length) return Response.json({ error: "no news yet" }, { status: 503 });
    const { seen: _, ...shown } = world;
    return Response.json(shown, { headers: { "Access-Control-Allow-Origin": "*", "Cache-Control": "max-age=300" } });
  },
  scheduled: (_event, env) => collect(env, Date.now()),
};
