// One-off archive of Ukrainian football news from the last 30 days.
// Collects from the official league and federation sites plus GDELT and Bing News
// (which index thousands of outlets), then writes each item as an English article.
// Runs as its own Durable Object alarm, one small tick per minute, so it stays within
// the Workers request limits and the Gemini free-tier rate.

const DAYS = 30;
const UA_MONTHS = {
  січня: 1, лютого: 2, березня: 3, квітня: 4, травня: 5, червня: 6,
  липня: 7, серпня: 8, вересня: 9, жовтня: 10, листопада: 11, грудня: 12,
};

const CLUBS = [
  ["Shakhtar", "Shakhtar Donetsk"],
  ["Dynamo Kyiv|Dynamo Kiev|Dinamo Kiev|Dinamo Kyiv|Динамо", "Dynamo Kyiv"],
  ["Polissya|Polissia|Полісся", "Polissya Zhytomyr"],
  ["LNZ|ЛНЗ", "LNZ Cherkasy"],
  ["Kryvbas|Кривбас", "Kryvbas Kryvyi Rih"],
  ["Karpaty|Карпати", "Karpaty Lviv"],
  ["Zorya|Зоря", "Zorya Luhansk"],
  ["Oleksandriya|Олександрія", "FC Oleksandriya"],
  ["Rukh Lviv|Рух", "Rukh Lviv"],
  ["Obolon|Оболонь", "Obolon Kyiv"],
  ["Veres|Верес", "Veres Rivne"],
  ["Kolos|Колос", "Kolos Kovalivka"],
  ["Chornomorets|Чорноморець", "Chornomorets Odesa"],
  ["Metalist 1925|Металіст 1925", "Metalist 1925 Kharkiv"],
  ["Epitsentr|Epicentr|Епіцентр", "FC Epitsentr"],
  ["Kudrivka|Кудрівка", "FC Kudrivka"],
  ["Bukovyna|Буковина", "Bukovyna Chernivtsi"],
  ["Lviv Bereh|Бережани", "football Lviv"],
];
const PLAYERS =
  "Mudryk|Zinchenko|Dovbyk|Rebrov|Sudakov|Trubin|Lunin|Tsygankov|Tsyhankov|Yarmolenko|Malinovskyi|Mykolenko|Zabarnyi|Shevchenko|Yaremchuk|Vanat|Shaparenko|Zubkov|Brazhko|Matviienko|Svatok|Bondar|Talovierov|Riznyk|Bushchan|Kryskiv|Nazaryna|Sydorchuk|Konoplia|Tymchyk|Yarmoliuk|Pikhalonok|Bondarenko|Mykhailichenko|Pusic|Turran|Shovkovskyi|Шовковський|Ребров";
const TEAMS = new RegExp(
  CLUBS.map((c) => c[0]).join("|") + "|" + PLAYERS + "|УПЛ|УАФ|збірн",
  "i",
);
function relevant(t) {
  if (/dinamo (zagreb|bucure|tbilisi|minsk|moscow)|dynamo (moscow|dresden|berlin|brest|minsk)/i.test(t))
    return false;
  if (TEAMS.test(t)) return true;
  return /ukrain/i.test(t) && /football|soccer|premier league|world cup|uefa|fifa|euro 20|nations league|goalkeeper|striker|midfielder|defender|coach/i.test(t);
}

const GDELT_QUERIES = [
  '("Shakhtar Donetsk" OR "Dynamo Kyiv" OR "Dynamo Kiev" OR "Polissya Zhytomyr" OR "Ukrainian Premier League")',
  '("Ukraine national team" OR "Ukraine football" OR "Ukrainian football" OR "Ukraine soccer" OR "Ukrainian Association of Football")',
  '(Mudryk OR Zinchenko OR Dovbyk OR Sudakov OR Trubin OR Lunin OR Tsygankov OR Zabarnyi OR Mykolenko OR Malinovskyi)',
  '(Rebrov OR Yarmolenko OR Yaremchuk OR Vanat OR Shaparenko OR Zubkov OR Brazhko OR Matviienko OR Bondar OR Shovkovskyi)',
  '("LNZ Cherkasy" OR "Kryvbas" OR "Karpaty Lviv" OR "Zorya Luhansk" OR "Oleksandriya" OR "Rukh Lviv" OR "Metalist 1925" OR "Veres Rivne")',
  '("Shakhtar" football)',
  '("Ukraine" "World Cup" football)',
];
const BING_QUERIES = [
  "Shakhtar Donetsk", "Dynamo Kyiv", "Dynamo Kiev", "Polissya Zhytomyr",
  "Ukrainian Premier League", "Ukraine national football team", "Ukraine World Cup qualifying",
  "Ukraine football", "Ukrainian footballer", "Mykhailo Mudryk", "Oleksandr Zinchenko",
  "Artem Dovbyk", "Georgiy Sudakov", "Anatoliy Trubin", "Andriy Lunin", "Viktor Tsygankov",
  "Illia Zabarnyi", "Vitaliy Mykolenko", "Ruslan Malinovskyi", "Serhiy Rebrov",
  "Andriy Yarmolenko", "Roman Yaremchuk", "Vladyslav Vanat", "Oleksandr Zubkov",
  "Mykola Matviienko", "Valeriy Bondar", "Oleksandr Shovkovskyi", "Arda Turan Shakhtar",
  "LNZ Cherkasy", "Kryvbas football", "Karpaty Lviv", "Zorya Luhansk",
  "Ukraine women football", "Ukraine U21 football", "Shakhtar Conference League",
  "Dynamo Kyiv Europa League", "Ukrainian Cup football", "Andriy Shevchenko UAF",
];

function seeds() {
  const t = [
    ["upl", "https://upl.ua/ua/news/index?page=1&per-page=10", 1],
    ["uaf", "https://uaf.ua/news?page=1", 1],
  ];
  for (const q of GDELT_QUERIES)
    t.push([
      "gdelt",
      "https://api.gdeltproject.org/api/v2/doc/doc?mode=artlist&format=json&sort=datedesc&maxrecords=250&timespan=" +
        DAYS + "d&query=" + encodeURIComponent(q + " sourcelang:english"),
      0,
    ]);
  for (const q of BING_QUERIES)
    for (const extra of ["", " news"])
      t.push([
        "bing",
        "https://www.bing.com/news/search?format=rss&count=100&q=" + encodeURIComponent(q + extra),
        0,
      ]);
  return t;
}

const DESK_DAYS = 14;
const DESK_QUERIES = {
  "War in Ukraine": ["Ukraine war", "Russian attack Ukraine", "Ukraine front line", "Pokrovsk", "Kostiantynivka", "Zaporizhzhia attack", "Kharkiv attack", "Ukraine drone strike Russia", "Russian missile attack Ukraine", "Odesa attack", "Dnipro strike", "Sumy attack"],
  Kyiv: ["Kyiv", "Kyiv attack", "Kyiv city council", "Klitschko Kyiv", "Kyiv metro", "Kyiv blackout", "Kyiv residents", "Kyiv Christmas"],
  Defense: ["Ukraine air defense", "Ukraine weapons aid", "Ukraine defense industry", "Patriot Ukraine", "F-16 Ukraine", "Ukraine military aid package", "Ukraine mobilization", "Ukraine defence minister", "Ukraine long-range drones"],
  Energy: ["Ukraine energy", "Ukrenergo", "Ukraine power outages", "Ukraine gas storage", "Naftogaz", "Zaporizhzhia nuclear plant", "Ukraine electricity imports", "Ukraine power grid attack"],
  Diplomacy: ["Ukraine peace talks", "Zelensky", "Ukraine EU accession", "Ukraine NATO", "Russia sanctions Ukraine", "Sybiha", "Ukraine United States talks", "Ukraine ceasefire", "Ukraine security guarantees"],
  Economy: ["Ukraine economy", "National Bank of Ukraine", "hryvnia", "Ukraine budget", "Ukraine IMF", "Ukraine reconstruction investment", "Ukraine grain exports", "frozen Russian assets Ukraine"],
  Technology: ["Ukraine technology", "Ukrainian startup", "Ukraine IT industry", "Diia Ukraine", "Ukraine drone technology", "Ukraine cyberattack", "Starlink Ukraine", "Ukraine artificial intelligence"],
  Culture: ["Ukrainian culture", "Ukrainian film", "Ukrainian music", "Ukraine Eurovision", "Ukrainian artist", "Ukrainian book", "Ukraine museum heritage", "Ukrainian theatre"],
};
const DESK_ABOUT = {
  "War in Ukraine": "the Russian war against Ukraine: fighting, strikes, front lines, casualties, occupied areas",
  Kyiv: "the city of Kyiv: life in the capital, attacks on Kyiv, city services, events",
  Defense: "Ukraine's defence: weapons, military aid, air defence, the army, the defence industry",
  Energy: "Ukraine's energy: power grid, outages, gas, nuclear plants, electricity",
  Diplomacy: "diplomacy around Ukraine: talks, sanctions, alliances, EU and NATO, foreign visits",
  Economy: "Ukraine's economy: budget, central bank, currency, trade, investment, aid",
  Technology: "technology in or about Ukraine: tech companies, startups, drones as technology, cyber, digital state",
  Culture: "Ukrainian culture: film, music, books, art, heritage, Eurovision",
};
const UA_TIE = /ukrain|kyiv|kiev|zelensk|kharkiv|odesa|odessa|lviv|dnipro|zaporizh|donbas|donetsk|crimea|kherson|sumy|pokrovsk/i;

export async function setupBackfill(db) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS bf_tasks (url TEXT PRIMARY KEY, kind TEXT, page INT, done INT DEFAULT 0)",
    )
    .run();
  const n = await db.prepare("SELECT count(*) n FROM bf_tasks").first("n");
  if (!n)
    await db.batch(
      seeds().map(([k, u, p]) =>
        db.prepare("INSERT OR IGNORE INTO bf_tasks (url,kind,page,done) VALUES (?,?,?,0)").bind(u, k, p),
      ),
    );
  const cols = (await db.prepare("PRAGMA table_info(bf_tasks)").all()).results.map((c) => c.name);
  if (!cols.includes("desk")) {
    await db.prepare("ALTER TABLE bf_tasks ADD COLUMN desk TEXT").run();
    const rows = [];
    for (const [desk, qs] of Object.entries(DESK_QUERIES))
      for (const q of qs)
        for (const extra of ["", " news"])
          rows.push(
            db
              .prepare("INSERT OR IGNORE INTO bf_tasks (url,kind,page,done,desk) VALUES (?,?,0,0,?)")
              .bind("https://www.bing.com/news/search?format=rss&count=100&q=" + encodeURIComponent(q + extra), "bing", desk),
          );
    await db.batch(rows);
  }
}

function decode(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&mdash;/g, "—")
    .replace(/&laquo;|&raquo;/g, '"')
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
const kyivTs = (y, m, d, hh = 12, mm = 0) =>
  Date.UTC(+y, +m - 1, +d, +hh - 2, +mm); // Kyiv is UTC+2 in winter

function parseList(kind, text) {
  const out = [];
  if (kind === "upl") {
    for (const block of text.split('class="item-news"').slice(1)) {
      const id = block.match(/data-href="\/ua\/news\/view\/(\d+)"/)?.[1];
      const title = decode(block.match(/class="news-title">([\s\S]*?)<\/div>/)?.[1] || "");
      const d = block.match(/class="date">\s*(\d\d)\.(\d\d)\.(\d{4})(?:\s+(\d\d):(\d\d))?/);
      if (id && d && title)
        out.push({
          name: "UPL", lang: "uk", title, body: title,
          url: "https://upl.ua/ua/news/view/" + id,
          ts: kyivTs(d[3], d[2], d[1], d[4] || 12, d[5] || 0),
        });
    }
  } else if (kind === "uaf") {
    const re = /href="(?:https:\/\/uaf\.ua)?\/news\/([a-z0-9-]{8,})"[^>]*>([\s\S]*?)<\/a>/gi;
    const seen = new Map();
    for (const m of text.matchAll(re)) {
      if (m[1].startsWith("kategoriya")) continue;
      const title =
        decode(m[2]) || decode(m[0].match(/alt="([^"]+)"/)?.[1] || "") ||
        decode(m[2].match(/alt="([^"]+)"/)?.[1] || "");
      const after = text.slice(m.index, m.index + 2500);
      const d = after.match(/(\d{1,2})\s+([а-яіїєґ]+)\s+(\d{4}),?\s*(\d\d):(\d\d)/i);
      const prev = seen.get(m[1]) || {};
      if (!prev.title && title.length > 15) prev.title = title;
      if (!prev.ts && d && UA_MONTHS[d[2].toLowerCase()])
        prev.ts = kyivTs(d[3], UA_MONTHS[d[2].toLowerCase()], d[1], d[4], d[5]);
      seen.set(m[1], prev);
    }
    for (const [slug, v] of seen)
      if (v.title && v.ts)
        out.push({
          name: "UAF", lang: "uk", title: v.title, body: v.title,
          url: "https://uaf.ua/news/" + slug, ts: v.ts,
        });
  } else if (kind === "gdelt") {
    let j;
    try {
      j = JSON.parse(text);
    } catch {
      return out;
    }
    for (const a of j.articles || []) {
      const d = a.seendate?.match(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)/);
      if (!d || !a.url || !a.title) continue;
      out.push({
        name: a.domain || new URL(a.url).hostname, lang: "en",
        title: decode(a.title), body: decode(a.title), url: a.url,
        ts: Date.UTC(+d[1], +d[2] - 1, +d[3], +d[4], +d[5]),
      });
    }
  } else if (kind === "bing") {
    for (const part of text.split("<item>").slice(1)) {
      const tag = (k) => decode(part.split("<" + k + ">")[1]?.split("</" + k + ">")[0] || "");
      let link = tag("link");
      const real = link.match(/[?&]url=([^&]+)/i)?.[1];
      if (real) link = decodeURIComponent(real);
      const ts = Date.parse(tag("pubDate"));
      if (!link.startsWith("http") || !Number.isFinite(ts)) continue;
      out.push({
        name: tag("News:Source") || new URL(link).hostname.replace(/^www\./, ""),
        lang: "en", title: tag("title"), body: tag("description") || tag("title"),
        url: link, ts,
      });
    }
  }
  return out;
}

const norm = (s) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
function similar(a, b) {
  const A = new Set(a.split(" ").filter((w) => w.length > 2)),
    B = new Set(b.split(" ").filter((w) => w.length > 2));
  return a === b || [...A].filter((w) => B.has(w)).length >= Math.max(4, 0.7 * Math.max(A.size, B.size));
}
const hash = (s) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0;
  return String(h);
};
const day = (t) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
const SRC_INDEX = { upl: 90, uaf: 91, gdelt: 92, bing: 93 };

async function collect(env, budget) {
  const db = env.DB;
  const { results: tasks } = await db
    .prepare("SELECT url,kind,page,desk FROM bf_tasks WHERE done=0 ORDER BY kind='gdelt' DESC, rowid LIMIT ?")
    .bind(budget)
    .all();
  if (!tasks.length) return 0;
  const cutoff = Date.now() - DAYS * 86400000;
  const { results: have } = await db
    .prepare("SELECT title FROM briefs WHERE json_extract(data,'$.bf')=1 OR ts>?")
    .bind(cutoff)
    .all();
  const keys = have.map((h) => h.title);
  let gdeltDone = false, added = 0;
  const stmts = [];
  for (const t of tasks) {
    if (t.kind === "gdelt" && gdeltDone) continue; // GDELT asks for one request per few seconds
    let items = [], ok = false;
    try {
      const r = await fetch(t.url, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; KyivFrontlineBot/1.0; +https://thekyivfrontline.com)" },
        signal: AbortSignal.timeout(15000),
      });
      if (r.ok) {
        items = parseList(t.kind, await r.text());
        ok = true;
      }
    } catch (e) {
      console.log("bf fetch", t.kind, e.name);
    }
    if (t.kind === "gdelt") gdeltDone = true;
    let oldest = Infinity;
    const deskName = t.desk || "Sport";
    const since = t.desk ? Date.now() - DESK_DAYS * 86400000 : cutoff;
    for (const x of items) {
      oldest = Math.min(oldest, x.ts);
      if (x.ts < since || x.ts > Date.now() + 3600000) continue;
      const text = x.title + " " + x.body;
      if (t.desk) {
        if (!UA_TIE.test(text)) continue;
        if (deskName === "Kyiv" && !/kyiv|kiev/i.test(text)) continue;
      } else if (x.lang === "en" && !relevant(text)) continue;
      const key = norm(x.title);
      if (key.length < 15 || keys.some((k) => similar(k, key))) continue;
      keys.push(key);
      const id = "brief-" + SRC_INDEX[t.kind] + "-" + hash(x.url);
      const data = { ...x, id, key, desk: deskName, forcedDesk: deskName, bf: 1 };
      stmts.push(
        db.prepare("INSERT OR IGNORE INTO briefs VALUES (?,?,?,?,?)").bind(id, key, day(x.ts), x.ts, JSON.stringify(data)),
      );
      added++;
    }
    stmts.push(db.prepare("UPDATE bf_tasks SET done=? WHERE url=?").bind(ok ? 1 : 2, t.url));
    // Paginated official sites: keep going back until the page is older than 30 days.
    if (ok && t.page && items.length && oldest >= cutoff && t.page < 80) {
      const next = t.url.replace(/page=\d+/, "page=" + (t.page + 1));
      stmts.push(
        db.prepare("INSERT OR IGNORE INTO bf_tasks (url,kind,page,done,desk) VALUES (?,?,?,0,?)").bind(next, t.kind, t.page + 1, t.desk || null),
      );
    }
  }
  if (stmts.length) await db.batch(stmts);
  return added;
}

const WRITE_PROMPT =
  "You are a sports desk writer for an English-language news site about Ukraine. You get the text of one football news item, possibly in Ukrainian. First decide if it is really about Ukrainian football: a Ukrainian club, a Ukrainian national team, the Ukrainian league or cup, the Ukrainian football federation, or a Ukrainian player or coach. Then write the story in English like an experienced human sports journalist: plain, concrete, varied sentences, no filler, no markdown, no emojis, no bullet points. Use ONLY facts in the source; never invent scores, names, dates, quotes or numbers. Never name or mention the source, any outlet, channel or website, and never write 'according to' or 'reportedly'. The body: three short paragraphs separated by a blank line, 1000 to 1400 characters in total; first what happened, then context, then careful analysis of what it may mean for the club, player or team, using 'likely' or 'may' for judgement. Reply with JSON only: {\"relevant\": true or false, \"title\": \"English headline, max 90 characters, sentence case\", \"deck\": \"one English sentence summary, max 180 characters\", \"body\": \"...\"}";

function deskPrompt(desk) {
  if (desk === "Sport" || !DESK_ABOUT[desk]) return WRITE_PROMPT;
  return WRITE_PROMPT.replace("You are a sports desk writer", "You are a news desk writer")
    .replace(
      /First decide if it is really about Ukrainian football:[^.]*\./,
      "First decide if it is really a news story about " + DESK_ABOUT[desk] + ".",
    )
    .replace("experienced human sports journalist", "experienced human journalist")
    .replace("for the club, player or team", "for Ukraine and the people affected");
}
async function write(env, x, srcText, llm) {
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await llm(deskPrompt(x.forcedDesk), "SOURCE:\n" + srcText.slice(0, 6000), { json: true, max: 1200 });
    if (r === "quota") return "quota";
    if (!r) continue;
    let j;
    try {
      j = JSON.parse(r.match(/\{[\s\S]*\}/)?.[0] || "");
    } catch {
      continue;
    }
    if (j.relevant === false) return "irrelevant";
    const body = String(j.body || "").replace(/[*#_`]/g, "").replace(/\r/g, "").replace(/\n{3,}/g, "\n\n").trim();
    const title = String(j.title || "").trim(), deck = String(j.deck || "").trim();
    const site = (x.name || "").toLowerCase().replace(/^www\./, "").split(".")[0];
    const all = title + deck + body;
    if (
      body.length >= 700 && body.length <= 1900 && title.length >= 15 && title.length <= 120 &&
      deck.length >= 20 && !/[\u0400-\u04ff]/.test(all) &&
      !/https?:|www\.|according to|reportedly/i.test(all) &&
      !(site.length > 3 && all.toLowerCase().includes(site))
    )
      return { title, deck, body: body.split(/\n\s*\n/).filter(Boolean).join("\n\n") };
  }
  return null;
}

const DESK_IMAGE = {
  "War in Ukraine": "Ukrainian soldiers Ukraine", Kyiv: "Kyiv city", Defense: "Ukrainian air defence",
  Energy: "power substation Ukraine", Diplomacy: "flag of Ukraine European Union", Economy: "Kyiv business district",
  Technology: "drone operator Ukraine", Culture: "Ukrainian folk culture",
};
function imageQuery(text, desk) {
  if (desk && desk !== "Sport") {
    const m = text.match(/\b(Zelensky|Zelenskyy|Klitschko|Sybiha|Svyrydenko|Shmyhal|Fedorov|Umerov|Syrskyi|Budanov|Macron|Merz|Starmer|Tusk|Erdogan|Trump|Rutte|von der Leyen)\b/);
    return m ? m[1] : DESK_IMAGE[desk];
  }
  for (const [re, q] of CLUBS) if (new RegExp(re, "i").test(text)) return q + " football";
  if (/women|жін/i.test(text)) return "Ukraine women national football team";
  if (/national team|збірн|qualif|World Cup|Nations League/i.test(text)) return "Ukraine national football team";
  return "football match Ukraine stadium";
}

export async function backfillTick(env, h) {
  const db = env.DB;
  await h.loadUsedImages?.(db).catch(() => {});
  await setupBackfill(db);
  // Collect first: about 12 list pages per minute.
  const pending = await db.prepare("SELECT count(*) n FROM bf_tasks WHERE done=0").first("n");
  let collected = 0;
  if (pending) collected = await collect(env, 12);
  // Then write up to 5 articles (source page + Gemini + Commons search each).
  const { results } = await db
    .prepare(
      "WITH c AS (SELECT id,data,json_extract(data,'$.forcedDesk') d, ROW_NUMBER() OVER (PARTITION BY json_extract(data,'$.forcedDesk') ORDER BY ts DESC) rn FROM briefs WHERE json_extract(data,'$.bf')=1 AND json_extract(data,'$.long') IS NULL AND coalesce(json_extract(data,'$.tried'),0)<2), w AS (SELECT coalesce(json_extract(data,'$.forcedDesk'),json_extract(data,'$.desk')) d, count(*) n FROM briefs WHERE json_extract(data,'$.long') IS NOT NULL AND ts > (strftime('%s','now')-14*86400)*1000 GROUP BY 1) SELECT c.id,c.data FROM c LEFT JOIN w ON w.d=c.d ORDER BY c.rn, coalesce(w.n,0) LIMIT ?",
    )
    .bind(pending ? 4 : 8)
    .all();
  let written = 0;
  for (const row of results) {
    const x = JSON.parse(row.data);
    const src = await h.sourceText(x);
    if (src.length < 250) {
      await db.prepare("DELETE FROM briefs WHERE id=?").bind(row.id).run();
      continue;
    }
    const out = await write(env, x, src, h.llm);
    if (out === "quota") break;
    if (out === "irrelevant") {
      await db.prepare("DELETE FROM briefs WHERE id=?").bind(row.id).run();
      continue;
    }
    if (!out) {
      x.tried = (x.tried || 0) + 1;
      await db.prepare("UPDATE briefs SET data=? WHERE id=?").bind(JSON.stringify(x), row.id).run();
      continue;
    }
    // Drop it if an English article on the same story already exists.
    const key = norm(out.title);
    const { results: near } = await db
      .prepare(
        "SELECT title FROM briefs WHERE id<>? AND json_extract(data,'$.desk')='Sport' AND json_extract(data,'$.long') IS NOT NULL AND ts BETWEEN ? AND ?",
      )
      .bind(row.id, x.ts - 2 * 86400000, x.ts + 2 * 86400000)
      .all();
    if (near.some((n) => similar(n.title, key))) {
      await db.prepare("DELETE FROM briefs WHERE id=?").bind(row.id).run();
      continue;
    }
    x.origTitle = x.title;
    x.title = out.title;
    x.body = out.deck;
    x.long = out.body;
    x.key = key;
    x.lang = "en";
    const img = await h.commonsImage(imageQuery(x.origTitle + " " + out.title + " " + out.body, x.forcedDesk), x).catch(() => null);
    if (img && !img.error) x.img = img;
    try {
      await db.prepare("UPDATE briefs SET title=?, data=? WHERE id=?").bind(key, JSON.stringify(x), row.id).run();
      written++;
    } catch {
      await db.prepare("DELETE FROM briefs WHERE id=?").bind(row.id).run(); // same headline already exists
    }
  }
  const left = await db
    .prepare(
      "SELECT (SELECT count(*) FROM bf_tasks WHERE done=0) + (SELECT count(*) FROM briefs WHERE json_extract(data,'$.bf')=1 AND json_extract(data,'$.long') IS NULL AND coalesce(json_extract(data,'$.tried'),0)<2) n",
    )
    .first("n");
  console.log(JSON.stringify({ sportBackfill: true, collected, written, left }));
  return left;
}
