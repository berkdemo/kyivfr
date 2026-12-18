const outlets = {
  en: ["Ukrinform", "https://www.ukrinform.net/rss/block-lastnews"],
  uk: ["Укрінформ", "https://www.ukrinform.ua/rss/block-lastnews"],
  bbc: [
    "BBC Türkçe",
    "https://feeds.bbci.co.uk/turkce/rss.xml",
    "https://www.bbc.com",
  ],
  trt: ["TRT Haber · Dünya", "https://www.trthaber.com/dunya_articles.rss"],
  tr: [
    "Anadolu Ajansı · Dünya",
    "https://www.aa.com.tr/tr/rss/default?cat=dunya",
  ],
};
function clean(t) {
  return t
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(
      /&(amp|quot|lt|gt|apos|#39|#8217|#8211);/g,
      (_, k) =>
        ({
          amp: "&",
          quot: '"',
          lt: "<",
          gt: ">",
          apos: "'",
          "#39": "'",
          "#8217": "’",
          "#8211": "–",
        })[k],
    )
    .replace(/\s+/g, " ")
    .trim();
}
export function parse(xml, lang) {
  const [publisher, url, origin] = outlets[lang];
  const result = [];
  for (const part of xml.split(/<item(?:\s[^>]*)?>/i).slice(1, 61)) {
    const get = (tag) =>
      clean(part.split("<" + tag + ">")[1]?.split("</" + tag + ">")[0] || "");
    const title = get("title"),
      link = get("link"),
      date = Date.parse(get("pubDate"));
    if (
      title &&
      Number.isFinite(date) &&
      link.startsWith((origin || new URL(url).origin) + "/")
    )
      result.push({ title: title.slice(0, 240), link, date, publisher });
  }
  if (!result.length) throw Error("No items");
  return result.sort((a, b) => b.date - a.date).slice(0, 24);
}
async function read(url) {
  const c = new AbortController(),
    timer = setTimeout(() => c.abort(), 6500);
  try {
    const r = await fetch(url, { signal: c.signal, redirect: "follow" });
    if (!r.ok) throw Error("Upstream " + r.status);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}
async function fx() {
  try {
    const list = JSON.parse(
      await read(
        "https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json",
      ),
    );
    const rates = ["USD", "EUR"].map((cc) => list.find((x) => x.cc === cc));
    if (rates.every((x) => x?.rate > 0))
      return {
        bank: "NBU",
        rates: rates.map((x) => [x.rate]),
        date: rates[0].exchangedate,
      };
  } catch {}
  const list = JSON.parse(await read("https://api.monobank.ua/bank/currency"));
  const rates = [840, 978].map((id) =>
    list.find((x) => x.currencyCodeA === id && x.currencyCodeB === 980),
  );
  if (!rates.every((x) => x?.rateBuy > 0 && x.rateSell > 0))
    throw Error("No quotes");
  return {
    bank: "Monobank",
    rates: rates.map((x) => [x.rateBuy, x.rateSell]),
    date: rates[0].date * 1000,
  };
}
async function cache(db, key, ttl, load) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS digest (key TEXT PRIMARY KEY, value TEXT, ts INTEGER)",
    )
    .run();
  const old = await db
    .prepare("SELECT * FROM digest WHERE key=?")
    .bind(key)
    .first();
  if (old && old.ts > Date.now() - ttl)
    return { data: JSON.parse(old.value), ts: old.ts };
  try {
    const data = await load(),
      ts = Date.now();
    await db
      .prepare("INSERT OR REPLACE INTO digest VALUES(?,?,?)")
      .bind(key, JSON.stringify(data), ts)
      .run();
    return { data, ts };
  } catch (e) {
    if (old) return { data: JSON.parse(old.value), ts: old.ts, stale: true };
    throw e;
  }
}
export async function telegram(req, env) {
  const channel = env.TELEGRAM_CHANNEL;
  if (
    req.method !== "POST" ||
    !/^@[a-zA-Z0-9_]{5,32}$/.test(channel) ||
    !env.TELEGRAM_SECRET ||
    req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== env.TELEGRAM_SECRET
  )
    return new Response(null, { status: 403 });
  const update = await req.json(),
    post = update.channel_post || update.edited_channel_post;
  if (
    post?.chat?.type !== "channel" ||
    ("@" + post.chat.username).toLowerCase() !== channel.toLowerCase()
  )
    return new Response(null, { status: 204 });
  const title = (post.text || post.caption || "")
    .trim()
    .split("\n")[0]
    .slice(0, 240);
  if (
    !Number.isSafeInteger(post.message_id) ||
    !Number.isSafeInteger(post.date)
  )
    return new Response(null, { status: 400 });
  const db = env.DB;
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS telegram (channel TEXT,id INTEGER,title TEXT,ts INTEGER,PRIMARY KEY(channel,id))",
    )
    .run();
  await db.batch([
    db
      .prepare("INSERT OR REPLACE INTO telegram VALUES(?,?,?,?)")
      .bind(channel, post.message_id, title, post.date * 1000),
    db
      .prepare("DELETE FROM telegram WHERE ts<?")
      .bind(Date.now() - 7 * 86400000),
  ]);
  return new Response(null, { status: 204 });
}
export function channelPosts(html) {
  const data = [];
  for (const chunk of html.split('data-post="kyivfrontline/').slice(1)) {
    const id = chunk.match(/^(\d+)"/)?.[1];
    const date = Date.parse(chunk.match(/<time[^>]+datetime="([^"]+)"/)?.[1]);
    const raw = chunk.match(
      /<div class="tgme_widget_message_text[^>]*>([\s\S]*?)<\/div>/,
    )?.[1];
    if (!id || !Number.isFinite(date) || !raw) continue;
    const title = clean(raw.split(/<br\s*\/?>/i)[0]).replace(
      /&#(\d{1,6});/g,
      (_, v) => String.fromCodePoint(Number(v)),
    );
    if (title.length < 5) continue;
    data.push({
      date,
      title: title.length > 220 ? title.slice(0, 217) + "…" : title,
      link: "https://t.me/kyivfrontline/" + id,
      publisher: "@kyivfrontline",
    });
  }
  if (!data.length) throw Error("Channel unavailable");
  return data.sort((a, b) => b.date - a.date);
}
async function channel(env) {
  const feed = await cache(env.DB, "channel", 90000, async () =>
    channelPosts(await read("https://t.me/s/kyivfrontline")),
  ).catch(() => ({ data: [], stale: true }));
  if (env.TELEGRAM_CHANNEL === "@kyivfrontline" && env.TELEGRAM_SECRET) {
    const posts = await env.DB.prepare(
      "SELECT * FROM telegram WHERE channel=? AND ts>? AND length(title)>0 ORDER BY ts DESC LIMIT 20",
    )
      .bind(env.TELEGRAM_CHANNEL, Date.now() - 7 * 86400000)
      .all()
      .catch(() => ({ results: [] }));
    feed.data.unshift(
      ...posts.results.map((x) => ({
        title: x.title,
        date: x.ts,
        link: "https://t.me/" + x.channel.slice(1) + "/" + x.id,
        publisher: x.channel,
      })),
    );
    feed.data.sort((a, b) => b.date - a.date);
  }
  feed.data = [...new Map(feed.data.map((x) => [x.link, x])).values()];
  if (!feed.data.length) throw Error("No posts");
  return feed;
}
async function api(path, env) {
  if (path === "/api/channel") return channel(env);
  if (path === "/api/rates") return cache(env.DB, "rates", 1800000, fx);
  const lang = path.split("/").pop();
  if (!Object.hasOwn(outlets, lang)) throw Error("Language");
  const feed = await cache(env.DB, lang, 120000, async () => {
    if (lang !== "tr") return parse(await read(outlets[lang][1]), lang);
    const lists = await Promise.allSettled(
      ["tr", "bbc", "trt"].map(async (key) =>
        parse(await read(outlets[key][1]), key),
      ),
    );
    const data = lists.flatMap((x) =>
      x.status === "fulfilled" ? x.value : [],
    );
    if (!data.length) throw Error("Turkish sources unavailable");
    const priority = (item) =>
      /ukrayna|kıyiv|kiev|zelensk|kırım|rusya|karadeniz/i.test(item.title)
        ? 1
        : 0;
    return data
      .sort((a, b) => priority(b) - priority(a) || b.date - a.date)
      .slice(0, 24);
  }).catch(() => ({ data: [], stale: true }));
  if (!feed.data.length) throw Error("Feed unavailable");
  return feed;
}
export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path === "/api/telegram") return telegram(request, env);
    if (/^\/api\/(rates|channel|feed\/(uk|tr|en))$/.test(path)) {
      try {
        return Response.json(await api(path, env), {
          headers: { "Cache-Control": "no-store" },
        });
      } catch (e) {
        console.warn(path, e.message);
        return Response.json({ error: "unavailable" }, { status: 503 });
      }
    }
    const key = path === "/" ? "/index.html" : path;
    if (!Object.hasOwn(files, key))
      return new Response("Not found", { status: 404 });
    const [mime, b64] = files[key];
    return new Response(
      Uint8Array.from(atob(b64), (x) => x.charCodeAt(0)),
      {
        headers: {
          "Content-Type": mime,
          "Cache-Control":
            mime === "image/webp" ? "public, max-age=86400" : "no-cache",
          "X-Content-Type-Options": "nosniff",
        },
      },
    );
  },
};
