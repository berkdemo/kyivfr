import { backfillTick } from "./sport-backfill.js";
import {
  readWidget,
  refreshWidgets,
} from "./widgets.js";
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
const UA = {
  "user-agent":
    "Mozilla/5.0 (compatible; KyivFrontline/1.0; +https://thekyivfrontline.com)",
  accept: "text/html,application/rss+xml,application/xml;q=0.9,*/*;q=0.8",
};
const LIST_LIMIT = 140;
const CACHE_TTL = 60;
// Indexes 0-2 are kept: their ids already exist. New feeds are appended only.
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
  ["kyivindependent_official", "https://t.me/s/kyivindependent_official"],
  ["UkraineNowEnglish", "https://t.me/s/UkraineNowEnglish"],
  ["euromaidanpress", "https://t.me/s/euromaidanpress"],
  ["rferl", "https://t.me/s/rferl"],
  ["cnnbrk", "https://t.me/s/cnnbrk"],
  ["apnews", "https://t.me/s/apnews"],
  ["bbcbreaking", "https://t.me/s/bbcbreaking"],
  ["kyivpost_official", "https://t.me/s/kyivpost_official"],
  ["suspilnenews", "https://t.me/s/suspilnenews"],
  ["hromadske_ua", "https://t.me/s/hromadske_ua"],
  ["rbc_ukraine", "https://t.me/s/rbc_ukraine"],
  ["censor_net", "https://t.me/s/censor_net"],
  ["ukrpravda_news", "https://t.me/s/ukrpravda_news"],
  ["DeepStateUA", "https://t.me/s/DeepStateUA", "War in Ukraine"],
  ["OperativnoZSU", "https://t.me/s/OperativnoZSU", "War in Ukraine"],
  ["GeneralStaff_ua", "https://t.me/s/GeneralStaff_ua", "War in Ukraine"],
  ["tsaplienko", "https://t.me/s/tsaplienko"],
  ["insiderUKR", "https://t.me/s/insiderUKR"],
  ["TCH_channel", "https://t.me/s/TCH_channel"],
  ["novynylive", "https://t.me/s/novynylive"],
  ["spravdi", "https://t.me/s/spravdi"],
  ["Ukrenergo", "https://t.me/s/Ukrenergo", "Energy"],
  ["nbu_ua", "https://t.me/s/nbu_ua", "Economy"],
  ["SBUkr", "https://t.me/s/SBUkr", "Defense"],
  ["dsns_telegram", "https://t.me/s/dsns_telegram", "War in Ukraine"],
  ["pravda_gerashchenko", "https://t.me/s/pravda_gerashchenko"],
  ["cumhuriyet", "https://t.me/s/cumhuriyet", "War in Ukraine"],
  ["anadoluajansi", "https://t.me/s/anadoluajansi", "War in Ukraine"],
  ["yenisafak", "https://t.me/s/yenisafak", "War in Ukraine"],
  ["haber7", "https://t.me/s/haber7", "War in Ukraine"],
  ["sondakika", "https://t.me/s/sondakika", "War in Ukraine"],
  ["haberler", "https://t.me/s/haberler", "War in Ukraine"],
  ["bbc_turkce", "https://t.me/s/bbc_turkce", "War in Ukraine"],
  ["euronews_tr", "https://t.me/s/euronews_tr", "War in Ukraine"],
  ["ensonhaber", "https://t.me/s/ensonhaber", "War in Ukraine"],
  ["TechCrunch", "https://techcrunch.com/feed/", "Technology"],
  ["Breaking Defense", "https://breakingdefense.com/full-rss-feed/", "Defense"],
  ["Kyiv Post", "https://www.kyivpost.com/feed"],
  ["ESPN", "https://www.espn.com/espn/rss/news", "Sport"],
  ["ESPN Tennis", "https://www.espn.com/espn/rss/tennis/news", "Sport"],
  ["Sky Sports", "https://www.skysports.com/rss/12040", "Sport"],
  ["Sky Sports Football", "https://www.skysports.com/rss/11095", "Sport"],
  ["times_ukraina", "https://t.me/s/times_ukraina"],
  ["ukrainenow", "https://t.me/s/ukrainenow"],
  ["kievreal1", "https://t.me/s/kievreal1"],
  ["uniannet", "https://t.me/s/uniannet"],
  ["babel", "https://t.me/s/babel"],
  ["kpszsu", "https://t.me/s/kpszsu", "War in Ukraine"],
  ["V_Zelenskiy_official", "https://t.me/s/V_Zelenskiy_official"],
  ["CinCAFU", "https://t.me/s/CinCAFU", "Defense"],
  ["GeneralStaffZSU", "https://t.me/s/GeneralStaffZSU", "Defense"],
];
const DISABLED = new Set([
  "Al Jazeera",
  "rferl",
  "cnnbrk",
  "apnews",
  "bbcbreaking",
  "cumhuriyet",
  "anadoluajansi",
  "yenisafak",
  "haber7",
  "sondakika",
  "haberler",
  "bbc_turkce",
  "euronews_tr",
  "ensonhaber",
  "TechCrunch",
  "Breaking Defense",
  "ESPN",
  "ESPN Tennis",
  "Sky Sports",
  "Sky Sports Football",
]);
const PRIMARY = new Set([
  "The Kyiv Frontline",
  "times_ukraina",
  "insiderUKR",
  "ukrainenow",
  "UkraineNowEnglish",
  "kievreal1",
  "suspilnenews",
  "rbc_ukraine",
  "uniannet",
  "babel",
  "DeepStateUA",
  "kpszsu",
  "dsns_telegram",
  "V_Zelenskiy_official",
  "CinCAFU",
  "GeneralStaffZSU",
  "GeneralStaff_ua",
  "Ukrinform",
  "Kyiv Independent",
  "Ukrainska Pravda",
  "Kyiv Post",
  "kyivpost_official",
  "kyivindependent_official",
]);
const SPAM_SOURCE =
  /espn|sky sports|msn\.com|techcrunch|al jazeera|cnn|ap news|bbc breaking/i;
const UA_SPORT =
  /ukrain|kyiv|shakhtar|dynamo|upl|rebrov|mudryk|zinchenko|dovbyk|svitolina|kostyuk|usyk|lopukh|kharn|football association|збірн|упл|шахтар|динамо/i;
const STOCK = [
  ["War in Ukraine", "media/photo-30.webp", "White truck on a road during daytime", "Gabriel Santos", "https://unsplash.com/photos/white-truck-on-road-during-daytime-GBVDilE8yvI"],
  ["Defense", "media/photo-45.webp", "NATO flag flying above a classical statue", "Amir Arsalan Shamsabadi", "https://unsplash.com/photos/nato-flag-flying-above-a-classical-statue-with-a-bear-HKomK97QM9s"],
  ["Energy", "media/photo-20.webp", "Truss towers against the sky", "Matthew Henry", "https://unsplash.com/photos/photo-of-truss-towers-yETqkLnhsUI"],
  ["Diplomacy", "media/photo-13.webp", "European Union flag reflected on glass", "Fabian Kleiser", "https://unsplash.com/photos/european-union-flag-reflected-on-modern-building-glass-PvjMWiOOCkw"],
  ["Economy", "media/photo-1.webp", "St Andrew's Church overlooking Kyiv", "Nadin Nandin", "https://unsplash.com/photos/st-andrews-church-with-green-domes-overlooks-kyiv-cityscape-ct8ubBP9qoM"],
  ["Technology", "media/photo-15.webp", "European Union flag on a modern facade", "Natalie Dunn", "https://unsplash.com/photos/european-union-flag-on-modern-building-facade-jXoIwvg9HM8"],
  ["Culture", "media/photo-city.webp", "City architecture", "Unsplash", "https://unsplash.com/photos/photo-1511818966892-d7d671e672a2"],
  ["Kyiv", "media/photo-0.webp", "City view with a statue", "Glib Albovsky", "https://unsplash.com/photos/a-view-of-a-city-with-a-statue-in-the-middle-sbPI02mZqxs"],
  ["Sport", "media/photo-81.webp", "Stadium pitch with sprinklers", "T", "https://unsplash.com/photos/sprinklers-watering-a-stadium-pitch-filled-with-many-spectators-caTk4ZJHT3Y"],
  ["Ukraine", "media/photo-10.webp", "Blue and yellow striped flag", "Max Kukurudziak", "https://unsplash.com/photos/blue-and-yellow-striped-country-flag-qbc3Zmxw0G8"],
  ["War in Ukraine", "media/photo-73.webp", "Damaged building with broken windows", "mali desha", "https://unsplash.com/photos/demolished-building-with-broken-windows-and-rubble-ppyxyLK7aX8"],
  ["Diplomacy", "media/photo-53.webp", "Grand Place gothic architecture in Brussels", "Samuel Isaacs", "https://unsplash.com/photos/grand-place-gothic-architecture-in-brussels-weAm43Qu5Ag"],
  ["Energy", "media/photo-16.webp", "Church spire", "Raphael Andres", "https://unsplash.com/photos/riddarholmen-church-spire-in-stockholm-3cwvFD-YPtk"],
  ["Economy", "media/photo-36.webp", "Cargo ship on the water", "william william", "https://unsplash.com/photos/red-and-blue-cargo-ship-on-body-of-water-during-daytime-NndKt2kF1L4"],
  ["Culture", "media/photo-art.webp", "Art studio", "Unsplash", "https://unsplash.com/photos/photo-1513364776144-60967b0f800f"],
  ["Kyiv", "media/photo-48.webp", "City buildings near water", "Florian Wehde", "https://unsplash.com/photos/city-buildings-near-body-of-water-during-daytime-1uWanmgkd5g"],
];

const CTX = {
  Energy: [
    [
      "Ukraine's power system is built around large nuclear, thermal and hydro plants linked by a high-voltage grid, which is why damage to a single substation can change supply for whole regions. Outages are therefore announced by region and by queue, and the schedules are updated as repairs progress.",
      "Grid operators usually publish restoration estimates within hours, and households are asked to cut consumption in the evening peak so that planned outages stay short.",
    ],
    [
      "Energy news from the front-line period tends to move in a repeating pattern: a strike or technical fault, an emergency shutdown order, and then a slower phase of repairs and imports from neighbouring grids. Each step is reported separately, so the first report rarely shows the full picture.",
      "The practical signals to follow are the regional outage schedules, any change in electricity imports, and statements from the grid operator about the number of consumers reconnected.",
    ],
  ],
  Technology: [
    [
      "Ukraine's technology sector is one of the country's larger sources of export income, built on software services, product companies and a growing defence-technology community. The state also runs Diia, a digital services app that millions of people use for documents and public services.",
      "Tech news is easiest to judge by what ships rather than what is announced: a product release, a funding round or a change in the rules. Early announcements often lack prices, dates and technical detail, which come later.",
    ],
    [
      "Connectivity matters a great deal in wartime Ukraine. Mobile networks, satellite internet and earth-observation imagery are used by businesses, emergency services and the armed forces, and a story about any of them usually turns on a statement from the operator.",
      "Cybersecurity incidents are normally reported in stages: first an outage or a claim of an attack, then a statement from the affected organisation, and only later a technical analysis. Official notices from CERT-UA and the regulator are the best markers.",
    ],
  ],
  Economy: [
    [
      "Ukraine's economy is shaped by the war, by external financing and by how well exports and domestic production keep working. Budget decisions, central bank moves and trade figures are all read against that background.",
      "To judge whether a development is a one-off or a trend, look at the next monthly data release, the schedule of international financing and the central bank's rate decision.",
    ],
    [
      "Economic items often look small on their own, a tax change, a trade deal or a price figure, but they add up. Businesses, banks and households react to expected policy as much as to the policy itself.",
      "The useful follow-up indicators are inflation, the exchange rate, tax receipts and any announced change to the budget for the coming year.",
    ],
  ],
  Diplomacy: [
    [
      "Diplomatic news is usually a staged process: a meeting or call, a joint statement, and then the practical steps that follow, such as sanctions, aid packages or membership steps. The statement alone seldom settles anything.",
      "What to watch next is whether the wording is repeated by the other side, whether a date is set for a follow-up round, and whether concrete decisions reach the voting stage.",
    ],
    [
      "Ukraine's foreign policy rests on three tracks at once: security support from partners, European Union and NATO integration, and pressure on Russia through sanctions. A development on one track often affects the other two.",
      "Look for confirmation from more than one government, formal documents and, where relevant, votes by parliaments or councils, which carry more weight than public remarks.",
    ],
  ],
  Culture: [
    [
      "Cultural life in wartime Ukraine continues in museums, theatres, music venues and film, and it also carries a protective role, as institutions document, evacuate and restore heritage. Such stories are often about people as much as about events.",
      "Announcements of exhibitions, premieres and restoration projects usually come with dates and venues, which are the easiest details to confirm directly with the organisers.",
    ],
    [
      "Reports on art and heritage tend to combine a news hook, such as an opening or a loss, with longer background about the work and the people behind it. The first notice is usually short.",
      "For a fuller picture, follow the organisers' own channels and any later coverage from cultural institutions.",
    ],
  ],
  Defense: [
    [
      "Defence reporting relies on official statements, which are short and deliberately limited, and on later confirmation from independent observers. Numbers and locations in early reports are often adjusted as more data comes in.",
      "The reliable markers are announcements from the General Staff or the Air Force, repeated confirmation by several outlets, and changes in official alert status.",
    ],
    [
      "Equipment, training and supply news matters less as a single event than as part of a pipeline: decisions, funding, deliveries and then use at the front. Delays in any step change what is realistically available.",
      "To follow it, track delivery announcements, production figures from manufacturers and any parliamentary approval of the funding behind them.",
    ],
  ],
  Kyiv: [
    [
      "Kyiv's daily life is organised around alerts, shelters, transport and utilities. City services publish short notices about closures and schedules, and these change quickly, sometimes several times a day.",
      "For practical decisions, the city administration's official channels and the air-alert map are more reliable than relayed messages.",
    ],
    [
      "Local news in the capital covers public services, infrastructure repair and city rules. Many items affect only specific districts, so the exact address or metro station matters more than the headline.",
      "Check the district named in the notice, the date it applies to and whether the city has issued an update.",
    ],
  ],
  Sport: [
    [
      "Ukrainian sport continues under unusual conditions, with matches moved, played without spectators or hosted abroad. Results, schedules and venues can change at short notice, so fixtures are best confirmed on the day.",
      "Follow the league or federation announcements for kick-off times, venues and any change caused by air alerts.",
    ],
    [
      "Sport reports mix results with the story of how teams and athletes prepare, travel and train. Form over a few matches says more than a single score.",
      "The next fixture, injuries and the league table after the round are the quickest way to see whether a result changes anything.",
    ],
  ],
  "War in Ukraine": [
    [
      "Reports from the war come from official briefings, military statements and local authorities, and they are usually brief and cautious. A first message often changes after confirmation, so early casualty or damage figures should be treated as provisional.",
      "The most reliable follow-up is a second statement from the regional authorities or the General Staff, along with any change in air-alert status.",
    ],
    [
      "Events at the front and in rear areas are reported separately, and the same incident can appear under different names in different outlets. Place names, units and times are the details that most often get corrected.",
      "To follow a story, compare the official statement with later reports, and note what is confirmed and what is still described as preliminary.",
    ],
  ],
};
export function longBody(x, all) {
  const set = new Set(
    norm(x.title)
      .split(" ")
      .filter((w) => w.length > 4),
  );
  const rel = all
    .filter(
      (y) =>
        y.id !== x.id &&
        y.desk === x.desk &&
        norm(y.title)
          .split(" ")
          .filter((w) => set.has(w)).length >= 1,
    )
    .slice(0, 3)
    .map((y) => y.title.replace(/[.\s]+$/, ""));
  const c = CTX[x.desk] || CTX["War in Ukraine"],
    n = Number(hash(x.id)) % c.length,
    a = c[n],
    b = c[(n + 1) % c.length];
  const lead =
    x.body.endsWith(".") || /[!?]$/.test(x.body) ? x.body : x.body + ".";
  const parts = [
    x.title.replace(/[.\s]+$/, "") + ". " + lead,
    "Why it matters. " + a[0],
    rel.length
      ? "Also on this desk. Related reports include: " + rel.join("; ") + "."
      : "",
    "What to watch. " + a[1],
  ].filter(Boolean);
  let out = parts.join("\n\n");
  if (out.length < 1000) out += "\n\nMore context. " + b[0] + " " + b[1];
  return out.length > 1500 ? parts.join("\n\n") : out;
}
const DAILY_LIMIT = 360,
  PER_RUN = 40,
  BATCH = 12;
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
    [
      "Energy",
      /power grid|electric|outage|energy|nuclear plant|енерг|світл|відключен|електро/,
    ],
    [
      "Technology",
      /\btechnolog|\bsoftware|artificial intelligence|\bai\b|\bchips?\b|semiconductor|cyber|hackers?|satellite|starlink|\bstartups?|\binternet\b|smartphone|robot|\bspace(x| agency| station|craft)?\b|nasa|openai|nvidia|google|\bapple\b|microsoft|tesla|quantum|blockchain|bitcoin|crypto|gadget|iphone|android|gaming|\bdigital|\bdiia\b|data cent|cloud comput|drone (maker|tech|develop|startup|manufactur)|defen[cs]e tech|технолог|кібер|супутник|стартап|штучн.* інтелект|teknoloji|siber|uydu/,
    ],
    [
      "Economy",
      /econom|budget|trade|export|finance|bank|billion|tax |grain|odesa port|shipping|maritime|економ|бюджет|податк|гривн|нбу|банк/,
    ],
    [
      "Diplomacy",
      /summit|talks|negotiat|diploma|sanctions|ambassador|foreign minister|european union|переговор|саміт|санкц|посол|євросоюз/,
    ],
    [
      "Culture",
      /museum|music|artist|film|literature|culture|heritage|культур|музе|кіно|театр|виставк/,
    ],
    [
      "Defense",
      /defen[cs]e|military|task force|nato|оборон|зсу|генштаб|армі|військов/,
    ],
    ["Kyiv", /kyiv|київ/],
  ])
    if (r.test(s.toLowerCase())) return d;
  return /russia|war |strike|attack|occupation|frontline|війни|росі|[\u0400-\u04ff]/i.test(
    s,
  )
    ? "War in Ukraine"
    : "War in Ukraine";
}
export function parse(xml, index) {
  const [name, feed, forced] = feeds[index],
    out = [];
  function add(title, body, url, date, photo) {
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
    if (DISABLED.has(name)) return;
    if (
      /rubric-world/.test(feed) &&
      !/ukrain|kyiv|russia|moscow|nato|european union|black sea|zelensk|putin/i.test(
        title + " " + body,
      )
    )
      return;
    if (
      (forced === "Sport" || /sport|upl\.ua/i.test(feed + name)) &&
      !UA_SPORT.test(title + " " + body) &&
      !/ukrinform.net\/rss\/rubric-sports|upl\.ua/i.test(feed)
    )
      return;
    const lang = /[ыэъё]/i.test(title + body)
      ? "ru"
      : /[\u0400-\u04ff]/.test(title + body)
        ? "uk"
        : /[ğışĞİŞ]/.test(title + body)
          ? "tr"
          : "en";
    if (
      /sponsored|advertorial|casino|subscribe now|реклама|розіграш/i.test(
        title + body,
      )
    )
      return;
    const num = feed.startsWith("https://t.me/")
      ? hash(url)
      : index === 1
        ? url.split("/").filter(Boolean).pop()
        : index === 0
          ? url.match(/\/(\d{3,})(?:[-\/]|$)/)?.[1] || ""
          : [...url.matchAll(/(\d{5,})/g)].at(-1)?.[1] || hash(url);
    const id = "brief-" + index + "-" + num;
    if (!/^brief-\d{1,2}-[0-9]+$/.test(id)) return;
    out.push({
      id,
      name,
      url,
      title,
      lang,
      forcedDesk: forced,
      ts,
      body,
      desk: forced || desk(title + " " + body),
      key: norm(title),
      photo,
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
      const ts = Math.min(
        Date.now() - 60000,
        Date.parse(d[3] + "-" + d[2] + "-" + d[1] + "T09:00:00Z"),
      );
      add(
        title,
        "Ukrainian Premier League news.",
        "https://upl.ua/ua/news/view/" + nid,
        new Date(ts).toISOString(),
      );
    }
  } else if (feed.startsWith("https://t.me/s/")) {
    const ch = feed.split("/s/")[1];
    for (const part of xml
      .split(new RegExp('data-post="' + ch + "/", "i"))
      .slice(1)) {
      const id = part.match(/^\d+/)?.[0],
        text = part.match(
          /class="tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>/,
        )?.[1];
      if (!id || !text) continue;
      let lines = text
        .split(/<br\s*\/?>/i)
        .map(plain)
        .filter(Boolean);
      if (lines.length < 2) {
        const one = lines[0] || "";
        const m = one.match(/^(.{20,200}?[.!?])\s+(.{20,})$/u);
        if (m) lines = [m[1], m[2]];
        else if (one.length >= 40) lines = [one.slice(0, 140), one];
        else continue;
      }
      const [rawTitle, ...rest] = lines;
      const title = rawTitle
        .replace(/^[^\p{L}\d"“'‘]+/u, "")
        .replace(/\s+([.,!?;:])/g, "$1");
      const bad =
        /(https?:|t\.me|@[a-z]|\bWEB\b|facebook|youtube|instagram|підпис|підписатися|abone|subscribe|join us|donate|реклама)/i;
      if (!title || bad.test(title)) continue;
      const photo = part.match(
        /tgme_widget_message_photo_wrap[^>]+style="[^"]*background-image:url\('?(https:[^'")]+)/i,
      )?.[1];
      add(
        title,
        rest
          .filter((x) => !bad.test(x))
          .join(" ")
          .slice(0, 400) || title,
        "https://t.me/" + ch + "/" + id,
        part.match(/datetime="([^"]+)/)?.[1],
        photo,
      );
    }
  } else
    for (const part of xml.split("<item>").slice(1)) {
      const tag = (k) =>
        plain(part.split("<" + k + ">")[1]?.split("</" + k + ">")[0] || "");
      const body = tag("description") || tag("content:encoded");
      const ABBR =
        /(?:\b(?:Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec|Mr|Mrs|Ms|Dr|St|No|vs|Gen|Col|Lt|Sgt|Gov|Sen|Rep|Inc|Ltd|Corp)|\b[A-Z]|\d)\.$/;
      let excerpt = "";
      for (const m of body.matchAll(/[.!?](?=\s|$)/gu)) {
        const cut = body.slice(0, m.index + 1);
        if (cut.length > 400) break;
        if (cut.length >= 30 && !ABBR.test(cut)) {
          excerpt = cut;
          if (cut.length >= 90) break;
        }
      }
      if (excerpt) add(tag("title"), excerpt, tag("link"), tag("pubDate"));
    }
  return out.filter((x) => x.body.length >= 20);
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

const FOREIGN = /[\u0400-\u04ff]|[ğışĞİŞ]/;
async function toEnglish(env, text, lang) {
  if (!FOREIGN.test(text)) return text;
  try {
    if (!env.AI) return null;
    const r = await env.AI.run("@cf/meta/m2m100-1.2b", {
      text,
      source_lang: lang,
      target_lang: "en",
    });
    const out = (r.translated_text || "").replace(/\s+/g, " ").trim();
    return out.length >= 10 && !FOREIGN.test(out) ? out : null;
  } catch (e) {
    console.error("translate", e.name);
    return null;
  }
}

const GEMINI = "gemini-flash-lite-latest";
let lastGemini = 0;
let geminiBlockedUntil = 0;
const CF_MODEL = "@cf/mistralai/mistral-small-3.1-24b-instruct";
// Returns the model's text, "quota" when no model can answer right now, or null on failure.
export async function llm(env, system, user, { json = false, max = 900, temperature = 0.5 } = {}) {
  if (env.GEMINI_API_KEY && Date.now() > geminiBlockedUntil) {
    await paceGemini();
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI + ":generateContent",
      {
        method: "POST",
        headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: "user", parts: [{ text: user }] }],
          generationConfig: { temperature, maxOutputTokens: max, ...(json ? { responseMimeType: "application/json" } : {}) },
        }),
        signal: AbortSignal.timeout(30000),
      },
    ).catch(() => null);
    if (r?.ok)
      return ((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
    if (r?.status === 429) {
      const msg = await r.text();
      // Daily free quota: skip Gemini until it resets (midnight Pacific, about 08:00 UTC).
      if (/quota/i.test(msg)) {
        const d = new Date();
        d.setUTCHours(8, 5, 0, 0);
        if (d.getTime() < Date.now()) d.setUTCDate(d.getUTCDate() + 1);
        geminiBlockedUntil = d.getTime();
        console.log("gemini daily quota used, switching to Workers AI until", d.toISOString());
      } else geminiBlockedUntil = Date.now() + 60000;
    }
  }
  try {
    if (!env.AI) return null;
    const out = await env.AI.run(CF_MODEL, {
      messages: [
        { role: "system", content: system + (json ? " Reply with a single JSON object and nothing else." : "") },
        { role: "user", content: user },
      ],
      max_tokens: max,
      temperature,
    });
    const t = typeof out.response === "string" ? out.response : JSON.stringify(out.response || "");
    return t.trim() || null;
  } catch (e) {
    console.log("workers ai", e.message?.slice(0, 160));
    return /limit|quota|neuron|4006|429/i.test(e.message || "") ? "quota" : null;
  }
}
async function paceGemini() {
  const wait = lastGemini + 6500 - Date.now();
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastGemini = Date.now();
}
const PROMPT =
  "The source may be in Ukrainian, Russian or Turkish; when an original is given, trust it over the rough English. You are a news desk writer for an English-language site about Ukraine. Write like an experienced human journalist: plain, concrete, varied sentences, no filler, no bullet points, no headings, no markdown, no emojis. Use ONLY the facts in the source. Do not invent names, numbers, dates, places, quotes or causes. Do not name or mention the source, any outlet or any website, and do not write 'according to' or 'reportedly'. First retell what happened in your own words, then add careful analysis of what it could mean, using words such as 'likely' or 'may' wherever it is judgement. Length: between 1100 and 1450 characters, in exactly three short paragraphs separated by a blank line.";
async function sourceText(x) {
  if (x.url.startsWith("https://t.me/"))
    return x.origBody
      ? "Original (" + x.lang + "): " + x.origTitle + ". " + x.origBody + "\nRough English: " + x.title + ". " + x.body
      : x.title + ". " + x.body;
  try {
    const r = await fetch(x.url, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw 0;
    const ps = [...(await r.text()).matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)]
      .map((m) => plain(m[1]))
      .filter(
        (t) =>
          t.length > 60 &&
          !/subscribe|read also|follow us|copyright|cookie|all rights/i.test(t),
      );
    const text = ps.join(" ").slice(0, 3500);
    if (text.length > 200) return x.title + ". " + text;
  } catch (e) {}
  return x.title + ". " + x.body;
}
async function writeLong(env, x) {
  const src = await sourceText(x);
  for (let attempt = 0; attempt < 3; attempt++) {
    const raw = await llm(
      env,
      PROMPT,
      (attempt
        ? "Your previous answer did not follow the rules. Write three paragraphs, 1100 to 1400 characters in total, in English, never naming any outlet, channel or website.\n"
        : "") +
        "SOURCE:\n" +
        src,
      { max: 1024, temperature: 0.6 },
    );
    if (raw === "quota") return "quota";
    if (!raw) continue;
    const t = raw
      .replace(/[*#_`]/g, "")
      .replace(/\r/g, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    const parts = t.split(/\n\n/).filter(Boolean);
    const lowName = x.name.toLowerCase().replace(/_/g, " ");
    if (
      t.length >= 750 &&
      t.length <= 1900 &&
      parts.length >= 2 &&
      parts.length <= 5 &&
      !/https?:|www\.|according to|reportedly/i.test(t) &&
      !FOREIGN.test(t) &&
      !t.toLowerCase().includes(lowName)
    )
      return parts.join("\n\n");
  }
  return null;
}

const LICENSE = /^(cc0|public domain|pd[- ]|cc by(-sa)? [0-9])/i;
async function geminiRaw(env, body) {
  for (let i = 0; i < 2; i++) {
    await paceGemini();
    const r = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + GEMINI + ":generateContent",
      {
        method: "POST",
        headers: { "x-goog-api-key": env.GEMINI_API_KEY, "content-type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(30000),
      },
    ).catch(() => null);
    if (!r) return null;
    if (r.status === 429) {
      console.log("gemini 429 (sport)");
      if (i === 0) {
        await new Promise((ok) => setTimeout(ok, 30000));
        continue;
      }
      return "quota";
    }
    if (!r.ok) return null;
    return ((await r.json()).candidates?.[0]?.content?.parts?.[0]?.text || "").trim();
  }
  return "quota";
}
async function geminiText(env, system, user, max = 40) {
  return llm(env, system, user, { max, temperature: 0.2 });
}
async function geminiTextOld(env, system, user, max = 40) {
  await paceGemini();
  const r = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      GEMINI +
      ":generateContent",
    {
      method: "POST",
      headers: {
        "x-goog-api-key": env.GEMINI_API_KEY,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: [{ role: "user", parts: [{ text: user }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: max },
      }),
      signal: AbortSignal.timeout(20000),
    },
  );
  if (r.status === 429) {
    console.log("gemini 429 (image)", await r.text().then((x) => x.slice(0, 200)));
    return "quota";
  }
  if (!r.ok) return null;
  return (
    (await r.json()).candidates?.[0]?.content?.parts?.[0]?.text || ""
  ).trim();
}
async function pickImage(env, x) {
  const q = await geminiText(
    env,
    "You choose a photo to illustrate a news story, searched on Wikimedia Commons. Reply with ONLY an English image search query of 2 to 6 words, letters and spaces only. Rules. 0) Attacks, strikes or shelling that hit a named Ukrainian city or region: use that city's name plus 'city' (for example Zaporizhzhia city, Kharkiv city, Odesa city). 1) Other military or defence stories: name a Ukrainian armed forces subject, such as Ukrainian soldiers, drone operator, air defence, tank, artillery or military vehicle, and include the word Ukraine. Never ask for casualties, bodies, wounded people, destroyed buildings or any graphic damage. 2) Stories that name countries, alliances or organisations (EU, NATO, UN, USA, Poland and so on): the query may name them, for example flag of the European Union, NATO headquarters Brussels, European Parliament building. 3) Stories about an individual named person (president, minister, official, private person): use the person's full name as the query so that a photo of that person is found. Never substitute their institution or place: no presidential office, parliament, government quarter, skyline or courthouse. 4) Everything else: a concrete generic subject that fits the story, such as port, power substation, apartment building, hospital, stadium, wheat field, ship, city street.",
    x.title + ". " + x.body.slice(0, 300),
  );
  if (q === "quota") return "quota";
  const query = (q || "")
    .replace(/[^A-Za-z ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (query.length < 4 || query.length > 60) return null;
  return commonsImage(query, x);
}
// Commons photos already used on recent articles, so the same picture is not repeated.
const usedImages = new Set();
let usedLoadedAt = 0;
export async function loadUsedImages(db) {
  if (Date.now() - usedLoadedAt < 120000) return;
  const { results } = await db
    .prepare(
      "SELECT DISTINCT json_extract(data,'$.img.link') l FROM briefs WHERE json_extract(data,'$.img') IS NOT NULL AND ts > (strftime('%s','now')-7*86400)*1000",
    )
    .all();
  usedImages.clear();
  for (const r of results) if (r.l) usedImages.add(r.l);
  usedLoadedAt = Date.now();
}
async function commonsImage(query, x) {
  const api =
    "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=" +
    encodeURIComponent(query + " filetype:bitmap") +
    "&prop=imageinfo&iiprop=url|size|mime|extmetadata&iiurlwidth=1280";
  const r = await fetch(api, {
    headers: {
      "user-agent": "KyivFrontlineBot/1.0 (https://thekyivfrontline.com)",
    },
    signal: AbortSignal.timeout(10000),
  });
  if (!r.ok) return { error: r.status };
  const pages = Object.values((await r.json()).query?.pages || {}).sort(
    (a, b) => a.index - b.index,
  );
  const geo =
    /territor|border|occupied|frontline|front line|region|annex|geograph|\bmap\b/i.test(
      x.title + " " + x.body,
    );
  if (/ukrain/i.test(query))
    pages.sort(
      (a, b) =>
        (/ukrain/i.test(a.title) ? 0 : 1) - (/ukrain/i.test(b.title) ? 0 : 1) ||
        a.index - b.index,
    );
  for (const pg of pages) {
    if (usedImages.has(pg.imageinfo?.[0]?.descriptionurl)) continue;
    const i = pg.imageinfo?.[0],
      m = i?.extmetadata || {};
    if (
      !i ||
      i.mime !== "image/jpeg" ||
      i.width < 1000 ||
      i.width < i.height * 1.2
    )
      continue;
    if (
      /logo|coat of arms|diagram|poster|screenshot|meme|wanted|stamp|corpse|bodies|casualt|massacre|gore|wounded|praying|funeral/i.test(
        pg.title,
      )
    )
      continue;
    if (!geo && /\bmap\b/i.test(pg.title)) continue;
    const lic = plain(m.LicenseShortName?.value || "");
    if (!LICENSE.test(lic) || m.Restrictions?.value) continue;
    if (/watermark/i.test(plain(m.ImageDescription?.value || "") + pg.title))
      continue;
    const artist =
      plain(m.Artist?.value || "").slice(0, 60) || "Unknown author";
    usedImages.add(i.descriptionurl);
    return {
      url: i.thumburl,
      name: artist + " / Wikimedia Commons (" + lic + ")",
      link: i.descriptionurl,
      alt: "Illustrative photo: " + query,
    };
  }
  return null;
}
async function enrich(env, budget = 40) {
  await loadUsedImages(env.DB).catch(() => {});
  const { results } = await env.DB.prepare(
    "SELECT id,data FROM briefs WHERE (json_extract(data,'$.long') IS NULL AND coalesce(json_extract(data,'$.tried'),0)<3) OR (json_extract(data,'$.img') IS NULL AND coalesce(json_extract(data,'$.imgTried'),0)<2) AND json_extract(data,'$.bf') IS NULL ORDER BY ts DESC LIMIT 12",
  ).all();
  let done = 0;
  for (const row of results) {
    // Worst case per post: source page + 3 Gemini tries + image query + Commons search.
    if (budget < 6) break;
    budget -= 6;
    const x = JSON.parse(row.data);
    if (x.photo && !x.img)
      x.img = {
        url: x.photo,
        name: (x.name || "Telegram") + " / Telegram",
        link: x.url,
        alt: x.title,
      };
    if (FOREIGN.test((x.title || "") + " " + (x.body || ""))) {
      const lang = x.lang || (/[ыэъё]/i.test(x.title + x.body) ? "ru" : "uk");
      const title = await toEnglish(env, x.origTitle || x.title, lang);
      const body = await toEnglish(env, x.origBody || x.body, lang);
      if (title && body && !FOREIGN.test(title + body)) {
        x.origTitle = x.origTitle || x.title;
        x.origBody = x.origBody || x.body;
        x.title = title;
        x.body = body;
        x.lang = "en";
      }
    }
    if (!x.long && (x.tried || 0) < 3) {
      const out = await writeLong(env, x);
      if (out === "quota") break;
      if (out) {
        x.long = out;
        done++;
      } else x.tried = (x.tried || 0) + 1;
    }
    if (!x.img && (x.imgTried || 0) < 2) {
      const img = await pickImage(env, x).catch((e) => ({ error: e.name }));
      if (img === "quota") break;
      if (img?.error) x.imgErr = img.error;
      else if (img) x.img = img;
      else x.imgTried = (x.imgTried || 0) + 1;
    }
    await env.DB.prepare("UPDATE briefs SET data=? WHERE id=?")
      .bind(JSON.stringify(x), row.id)
      .run();
  }
  return done;
}
async function run(env) {
  const db = env.DB;
  await ensureSchema(db).catch(() => {});
  await refreshWidgets(db).catch((e) => console.error("widgets", e.name, e.message));
  // Every other 5-minute tick only writes articles, so it can use the whole request budget.
  const last = await db
    .prepare(
      "SELECT json_extract(state,'$.checkedAt') t FROM runs ORDER BY t DESC LIMIT 1",
    )
    .first("t")
    .catch(() => null);
  if (last && Date.now() - Date.parse(last) < 540000) {
    const enriched = await enrich(env, 46).catch((e) => {
      console.error("enrich", e.name, e.message);
      return -1;
    });
    console.log(JSON.stringify({ enrichOnly: true, enriched }));
    return;
  }
  const slot =
    Math.floor(Date.now() / 600000) % Math.ceil(feeds.length / BATCH);
  const results = await Promise.all(
    feeds.map(async ([name, url], i) => {
      if (DISABLED.has(name)) return { name, items: [], skipped: true };
      const primary = PRIMARY.has(name) || url.startsWith("https://t.me/s/");
      if (!primary && Math.floor(i / BATCH) !== slot)
        return { name, items: [], skipped: true };
      try {
        const r = await fetch(url, {
          headers: UA,
          redirect: "follow",
          signal: AbortSignal.timeout(12000),
        });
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
  ordered.sort((a, b) => {
    const ap = PRIMARY.has(a.name) || String(a.url).startsWith("https://t.me/") ? 0 : 1;
    const bp = PRIMARY.has(b.name) || String(b.url).startsWith("https://t.me/") ? 0 : 1;
    return ap - bp || b.ts - a.ts;
  });
  let translated = 0;
  for (const x of ordered) {
    if (batch.length >= Math.min(PER_RUN, DAILY_LIMIT - todayCount)) break;
    if (
      x.ts > now ||
      now - x.ts > 86400000 ||
      keys.some((k) => similar(k, x.key))
    )
      continue;
    if (x.desk === "Sport" && !UA_SPORT.test(x.title + " " + x.body + " " + x.name))
      continue;
    if (x.lang !== "en") {
      if (translated >= 24) continue;
      translated++;
      const title = await toEnglish(env, x.title, x.lang),
        body = await toEnglish(env, x.body, x.lang);
      if (!title || !body || title.length < 20) continue;
      x.origTitle = x.title;
      x.origBody = x.body;
      x.title = title;
      x.body = body;
      x.key = norm(title);
      x.desk = x.forcedDesk || desk(title + " " + body);
      if (keys.some((k) => similar(k, x.key))) continue;
    }
    if (FOREIGN.test(x.title + " " + x.body)) continue;
    if (x.photo && !x.img)
      x.img = {
        url: x.photo,
        name: x.name + " / Telegram",
        link: x.url,
        alt: x.title,
      };
    keys.push(x.key);
    batch.push(
      db
        .prepare(
          "INSERT OR IGNORE INTO briefs SELECT ?,?,?,?,? WHERE (SELECT count(*) FROM briefs WHERE day=?)<" +
            DAILY_LIMIT,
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
  const used = results.filter((r) => !r.skipped).length;
  state.enriched = await enrich(env, 46 - used).catch((e) => {
    console.error("enrich", e.name, e.message);
    return -1;
  });
  await db
    .prepare("INSERT OR REPLACE INTO runs VALUES (?,?)")
    .bind(Math.floor(now / 600000) % 144, JSON.stringify(state))
    .run();
  console.log(JSON.stringify(state));
}

async function ensureSchema(db) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS widgets(id TEXT PRIMARY KEY, data TEXT, updated INTEGER)",
    )
    .run();
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS diagnostics(id INTEGER PRIMARY KEY CHECK (id=1), data TEXT)",
    )
    .run();
}

async function noteError(db, path, err) {
  const data = JSON.stringify({
    at: new Date().toISOString(),
    path,
    name: err?.name || "Error",
    message: String(err?.message || err).slice(0, 400),
  });
  await db
    .prepare("INSERT OR REPLACE INTO diagnostics(id,data) VALUES (1,?)")
    .bind(data)
    .run()
    .catch(() => {});
}

function json(data, status = 200, cache = "public, max-age=30") {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": cache,
      "Access-Control-Allow-Origin": "*",
    },
  });
}

function staleKey(req) {
  const url = new URL(req.url);
  url.searchParams.set("kf_stale", "1");
  return new Request(url, { method: "GET" });
}

async function cached(req, ctx, builder) {
  const cache = typeof caches !== "undefined" ? caches.default : null;
  if (cache) {
    try {
      const hit = await cache.match(req);
      if (hit) return hit;
    } catch {}
  }
  try {
    const res = await builder();
    if (cache && res.ok && ctx?.waitUntil) {
      ctx.waitUntil(cache.put(req, res.clone()));
      const stale = new Response(res.clone().body, res);
      stale.headers.set("Cache-Control", "public, max-age=86400");
      ctx.waitUntil(cache.put(staleKey(req), stale));
    }
    return res;
  } catch (e) {
    if (cache) {
      try {
        const stale =
          (await cache.match(req)) || (await cache.match(staleKey(req)));
        if (stale) return stale;
      } catch {}
    }
    throw e;
  }
}

function publishable(x) {
  if (!x || !x.title || !x.id) return false;
  if (SPAM_SOURCE.test(x.name || "")) return false;
  if (FOREIGN.test((x.title || "") + " " + (x.body || ""))) return false;
  const deskName = x.forcedDesk || x.desk || desk((x.title || "") + " " + (x.body || ""));
  if (deskName === "Sport" && !UA_SPORT.test((x.title || "") + " " + (x.body || "") + " " + (x.name || "")))
    return false;
  return true;
}

function stockFor(x, used) {
  const deskName = x.forcedDesk || x.desk || "War in Ukraine";
  const pool = STOCK.filter((s) => s[0] === deskName || s[0] === "Ukraine");
  const list = pool.length ? pool : STOCK;
  for (let i = 0; i < list.length; i++) {
    const pick = list[(Number(hash(x.id)) + i) % list.length];
    if (!used.has(pick[1])) {
      used.add(pick[1]);
      return {
        image: pick[1],
        alt: pick[2],
        imageCredit: { name: pick[3], url: pick[4] },
      };
    }
  }
  const pick = list[Number(hash(x.id)) % list.length];
  return {
    image: pick[1],
    alt: pick[2],
    imageCredit: { name: pick[3], url: pick[4] },
  };
}
function format(x, used, all = [], compact = false) {
  const category = x.forcedDesk || desk(x.title + " " + x.body);
  const fallback = stockFor(x, used);
  const photo = x.img?.url || x.photo;
  if (photo) used.add(photo);
  const t = {
    title: x.title,
    deck: x.body,
    body: [
      new Date(x.ts).toLocaleString("en-GB", {
        timeZone: "Europe/Kyiv",
        dateStyle: "medium",
        timeStyle: "short",
      }) + " · Kyiv",
    ],
  };
  if (!compact) {
    if (x.long) t.body.push(...x.long.split("\n\n"));
    else if (x.body.length >= 40)
      t.body.push(...longBody({ ...x, desk: category }, all).split("\n\n"));
  } else t.body.push(x.body);
  return {
    id: x.id,
    publishedAt: new Date(x.ts).toISOString(),
    desk: category,
    war: ["Defense", "War in Ukraine"].includes(category),
    kind: x.long ? "Analysis" : "Brief",
    slot: category !== "Sport" && photo ? "latest" : "standard",
    topic: category,
    image: photo || fallback.image,
    imageCredit: x.img
      ? { name: x.img.name, url: x.img.link }
      : photo
        ? { name: x.name, url: x.url }
        : fallback.imageCredit,
    alt: x.img?.alt || fallback.alt,
    source: { name: x.name, url: x.url },
    translations: { en: t },
  };
}

async function loadBriefs(db, limit = LIST_LIMIT) {
  const { results } = await db
    .prepare("SELECT id, data FROM briefs ORDER BY ts DESC LIMIT ?")
    .bind(Math.min(180, Math.max(limit + 40, limit)))
    .all();
  const raw = [];
  for (const row of results || []) {
    try {
      const x = JSON.parse(row.data);
      x.id = x.id || row.id;
      if (publishable(x)) raw.push(x);
      if (raw.length >= limit) break;
    } catch {}
  }
  return raw;
}

function listPayload(raw, compact = true) {
  const used = new Set();
  const out = raw.map((x) => format(x, used, raw, compact));
  const hero = pickHero(out, raw);
  if (hero) hero.slot = "hero";
  return out;
}

function rssXml(stories) {
  const items = stories.slice(0, 50).map((s) => {
    const t = s.translations.en;
    const link = site + "/article/" + s.id;
    const img = /^https?:/.test(s.image) ? s.image : site + "/" + s.image;
    return (
      "<item><title>" +
      escapeXml(t.title) +
      "</title><link>" +
      link +
      "</link><guid>" +
      link +
      "</guid><pubDate>" +
      new Date(s.publishedAt).toUTCString() +
      "</pubDate><description>" +
      escapeXml(t.deck) +
      "</description><category>" +
      escapeXml(s.desk) +
      "</category><enclosure url=\"" +
      escapeXml(img) +
      "\" type=\"image/jpeg\"/></item>"
    );
  });
  return (
    '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>The Kyiv Frontline</title><link>' +
    site +
    "/</link><language>en</language><description>Ukraine news</description>" +
    items.join("") +
    "</channel></rss>"
  );
}

function escapeXml(s) {
  return String(s || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

async function spaShell(env) {
  if (env.SITE) {
    const home = await env.SITE.fetch(new Request(site + "/"));
    if (home.ok) {
      const html = await home.text();
      if (!/Just a moment/i.test(html))
        return html.replace(
          "<meta charset=utf-8>",
          '<meta charset=utf-8><base href="/">',
        );
    }
  }
  return (
    '<!doctype html><html lang=en><meta charset=utf-8><base href="/"><meta name=viewport content="width=device-width,initial-scale=1"><title>The Kyiv Frontline</title><link rel="stylesheet" href="/editorial.css"><main></main><script src="/language.js"></script><script src="/newsroom.js"></script><script src="/app.js"></script></html>'
  );
}
// The day's top story, chosen by rules: how many outlets carry the same story,
// how serious the desk and wording are, how fresh it is, and that it has a real photo.
const DESK_WEIGHT = {
  "War in Ukraine": 3, Defense: 2.5, Diplomacy: 2.5, Energy: 2, Kyiv: 2, Economy: 1.5,
  Technology: 1, Culture: 0.5, Sport: -99,
};
const BIG =
  /killed|dead|dies|death toll|massive|ballistic|missile|ceasefire|peace (talks|deal|plan)|summit|sanction|zelensk|putin|trump|nato|european union|\beu\b|blackout|nuclear|captured|liberat|offensive|record/i;
function pickHero(stories, raw) {
  const now = Date.now();
  const words = (t) => new Set(norm(t).split(" ").filter((w) => w.length > 4));
  const recent = raw.filter((y) => now - y.ts < 30 * 3600000).map((y) => words(y.title));
  let best = null, bestScore = -Infinity;
  for (const s of stories) {
    const age = (now - Date.parse(s.publishedAt)) / 3600000;
    if (age > 18 || !/^(https?:|media\/)/.test(s.image) || s.desk === "Sport") continue;
    if (/^ukraine-daily-/.test(s.id) || /^Ukraine news review\b/i.test(s.translations.en.title))
      continue;
    const w = words(s.translations.en.title);
    const coverage = recent.filter((r) => [...w].filter((x) => r.has(x)).length >= 3).length - 1;
    const text = s.translations.en.title + " " + s.translations.en.deck;
    const score =
      (DESK_WEIGHT[s.desk] ?? 1) + 1.5 * Math.min(coverage, 6) + (BIG.test(text) ? 2 : 0) - 0.2 * age;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }
  return best;
}
export async function sportFeed() {
  const sources = [
    "https://www.ukrinform.net/rss/rubric-sports",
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
              Number.isFinite(ts) &&
              !FOREIGN.test(title)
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
  async fetch(req, env, ctx) {
    const path = new URL(req.url).pathname;
    try {
      await ensureSchema(env.DB).catch(() => {});
      if (
        path.startsWith("/article/ukraine-daily-") ||
        path.startsWith("/editions/")
      )
        return new Response("Not found", { status: 404 });
      if (path === "/clock" && req.method === "POST")
        return env.CLOCK.get(env.CLOCK.idFromName("daily")).fetch(
          "https://clock/",
        );
      if (path === "/data/briefs-status.json") {
        let state = null,
          parseError = null;
        try {
          const raw = await env.DB.prepare(
            "SELECT state FROM runs ORDER BY slot DESC LIMIT 1",
          ).first("state");
          state = raw ? JSON.parse(raw) : null;
        } catch (e) {
          parseError = e.message || e.name;
        }
        const counts = await env.DB.prepare(
          "SELECT count(*) AS n FROM briefs",
        )
          .first()
          .catch(() => null);
        const diag = await env.DB.prepare(
          "SELECT data FROM diagnostics WHERE id=1",
        )
          .first("data")
          .catch(() => null);
        let lastError = null;
        try {
          lastError = diag ? JSON.parse(diag) : null;
        } catch {}
        return json({
          ok: !parseError,
          checkedAt: state?.checkedAt || null,
          day: state?.day || null,
          added: state?.added ?? null,
          total: state?.total ?? null,
          stored: counts?.n ?? 0,
          sources: state?.sources || [],
          enriched: state?.enriched ?? null,
          lastError,
          parseError,
        });
      }
      if (path === "/data/sport.json")
        return json(await sportFeed(), 200, "public, max-age=300");
      if (path === "/data/losses.json") {
        const live = await readWidget(env.DB, "losses");
        if (live) return json(live, 200, "public, max-age=300");
        await refreshWidgets(env.DB);
        const again = await readWidget(env.DB, "losses");
        if (again) return json(again, 200, "public, max-age=300");
        return json({ ok: false, error: "losses unavailable" }, 503, "no-store");
      }
      if (path === "/data/ukraine-pulse.json") {
        const live = await readWidget(env.DB, "ukraine-pulse");
        if (live?.fx?.nbu) return json(live, 200, "public, max-age=300");
        await refreshWidgets(env.DB);
        const again = await readWidget(env.DB, "ukraine-pulse");
        if (again?.fx?.nbu) return json(again, 200, "public, max-age=300");
        return json({ ok: false, error: "pulse unavailable" }, 503, "no-store");
      }
      if (path === "/rss.xml") {
        return await cached(req, ctx, async () => {
          const raw = await loadBriefs(env.DB, 80);
          return new Response(rssXml(listPayload(raw, true)), {
            headers: {
              "content-type": "application/rss+xml;charset=utf-8",
              "Cache-Control": "public, max-age=60",
            },
          });
        });
      }
      if (path === "/data/story.json") {
        const id = new URL(req.url).searchParams.get("id") || "";
        if (!/^brief-\d{1,2}-\d+$/.test(id))
          return json({ ok: false, error: "bad id" }, 400, "no-store");
        const row = await env.DB.prepare("SELECT data FROM briefs WHERE id=?")
          .bind(id)
          .first();
        if (!row?.data) return json({ ok: false, error: "not found" }, 404);
        const x = JSON.parse(row.data);
        if (!publishable(x)) return json({ ok: false, error: "not found" }, 404);
        return json(format(x, new Set(), [x], false), 200, "public, max-age=60");
      }
      if (
        path === "/section/sport" ||
        path === "/latest" ||
        path.startsWith("/article/brief-")
      ) {
        if (path.startsWith("/article/brief-")) {
          const id = path.slice(9);
          try {
            const row = await env.DB.prepare("SELECT id FROM briefs WHERE id=?")
              .bind(id)
              .first();
            if (!row) return new Response("Not found", { status: 404 });
          } catch (e) {
            console.error("article lookup", e.message || e.name);
          }
        }
        return new Response(await spaShell(env), {
          headers: {
            "Content-Type": "text/html;charset=utf-8",
            "Cache-Control": "public, max-age=30",
          },
        });
      }
      if (path !== "/data/stories.json")
        return new Response("Not found", { status: 404 });
      return await cached(req, ctx, async () => {
        const raw = await loadBriefs(env.DB, LIST_LIMIT);
        return json(listPayload(raw, true), 200, "public, max-age=" + CACHE_TTL);
      });
    } catch (e) {
      console.error("fetch", path, e.name, e.message);
      await noteError(env.DB, path, e);
      if (path === "/data/briefs-status.json")
        return json(
          {
            ok: false,
            error: e.message || e.name,
            name: e.name,
            path,
          },
          200,
          "no-store",
        );
      return json(
        { ok: false, error: e.message || e.name, name: e.name, path },
        500,
        "no-store",
      );
    }
  },
};

export class NewsClock {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
  }
  async fetch(req) {
    if (new URL(req.url).pathname === "/sport") {
      await this.ctx.storage.put("mode", "sport");
      if ((await this.ctx.storage.getAlarm()) === null)
        await this.ctx.storage.setAlarm(Date.now() + 1000);
      return Response.json({ sport: true });
    }
    if ((await this.ctx.storage.getAlarm()) === null)
      await this.ctx.storage.setAlarm(Date.now() + 1000);
    return Response.json({
      nextCheck: new Date(await this.ctx.storage.getAlarm()).toISOString(),
    });
  }
  async alarm() {
    if ((await this.ctx.storage.get("mode")) === "sport") {
      await this.ctx.storage.setAlarm(Date.now() + 60000);
      const left = await backfillTick(this.env, { sourceText, commonsImage, loadUsedImages, llm: (sys, user, o) => llm(this.env, sys, user, o) }).catch((e) => {
        console.error("sport backfill", e.name, e.message);
        return 1;
      });
      if (left === 0) {
        await this.ctx.storage.put("done", true);
        await this.ctx.storage.deleteAlarm();
      }
      return;
    }
    // Keep the archive writer alive; it stops itself when nothing is left.
    await this.env.CLOCK.get(this.env.CLOCK.idFromName("sport-backfill"))
      .fetch("https://clock/sport")
      .catch(() => null);
    await this.ctx.storage.setAlarm(Date.now() + 300000);
    await refreshWidgets(this.env.DB).catch(() => null);
    await run(this.env);
  }
}
