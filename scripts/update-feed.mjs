import fs from "node:fs";
import { execFileSync } from "node:child_process";
import { newsSitemap, robotsTxt, ukrainianRss } from "./news-feeds.mjs";
export const read = (name) =>
  JSON.parse(fs.readFileSync("data/" + name + ".json"));
const desks = [
  "Kyiv",
  "War in Ukraine",
  "Defense",
  "Energy",
  "Diplomacy",
  "Economy",
  "Technology",
  "Culture",
];
const iso = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(\.\d+)?Z$/.test(v) &&
  Number.isFinite(Date.parse(v));
const string = (v) => typeof v === "string" && v.trim();
const link = (v) => string(v) && new URL(v).protocol === "https:";
function validate(s) {
  const bad = () => {
    throw Error("Invalid article " + s.id);
  };
  if (
    !string(s.id) ||
    !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.id) ||
    !/[a-z]/.test(s.id) ||
    !iso(s.publishedAt) ||
    (s.updatedAt != null &&
      (!iso(s.updatedAt) ||
        Date.parse(s.updatedAt) < Date.parse(s.publishedAt)))
  )
    bad();
  if (
    !desks.includes(s.desk) ||
    typeof s.war !== "boolean" ||
    !["hero", "latest", "pick", "standard"].includes(s.slot) ||
    !["Report", "Analysis", "Brief", "Live Update"].includes(s.kind)
  )
    bad();
  if (
    ![s.topic, s.alt, s.source?.name, s.imageCredit?.name, s.image].every(
      string,
    ) ||
    !link(s.source.url) ||
    !link(s.imageCredit.url) ||
    !(
      (/^media\/[\w.-]+\.(jpg|png|webp)$/.test(s.image) &&
        fs.existsSync(s.image)) ||
      link(s.image)
    )
  )
    bad();
  if (!s.translations?.en) bad();
  for (const [l, t] of Object.entries(s.translations)) {
    if (
      !["en", "tr", "uk"].includes(l) ||
      ![t.title, t.deck].every(string) ||
      !Array.isArray(t.body) ||
      !t.body.length ||
      !t.body.every(string) ||
      [t.topic, t.alt].some((v) => v != null && !string(v))
    )
      bad();
  }
}
const write = (f, data) => {
  fs.writeFileSync(f + ".tmp", data);
  fs.renameSync(f + ".tmp", f);
};
const xml = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const prolog = '<?xml version="1.0" encoding="UTF-8"?>';
export const kyivDay = (date) =>
  new Date(date).toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
export function update(input) {
  write("regions.js","const uaRegions="+JSON.stringify(read("regions"))+";\n");
  const cfg = read("site-config"),
    base = cfg.siteUrl.replace(/\/$/, "");
  if (!link(base)) throw Error("Invalid siteUrl");
  const prev = read("stories"),
    map = new Map();
  const incoming = input
    ? JSON.parse(
        input.startsWith("https://")
          ? execFileSync("curl", ["-fsSL", "--max-time", "30", input])
          : fs.readFileSync(input),
      )
    : [];
  if (!Array.isArray(incoming)) throw Error("Expected JSON array");
  for (const s of [...prev, ...incoming]) {
    validate(s);
    const old = map.get(s.id);
    if (old && Date.parse(old.publishedAt) !== Date.parse(s.publishedAt))
      throw Error("Conflicting publication date " + s.id);
    if (
      !old ||
      Date.parse(s.updatedAt || s.publishedAt) >=
        Date.parse(old.updatedAt || old.publishedAt)
    )
      map.set(s.id, s);
  }
  const list = [...map.values()].sort(
    (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt),
  );
  if (!list.length) throw Error("Empty edition");
  fs.mkdirSync("data/archive", { recursive: true });
  for (const day of new Set(list.map((s) => kyivDay(s.publishedAt))))
    write(
      "data/archive/" + day + ".json",
      JSON.stringify(
        list.filter((s) => kyivDay(s.publishedAt) === day),
        null,
        2,
      ),
    );
  write("data/stories.json", JSON.stringify(list, null, 2) + "\n");
  write(
    "stories.js",
    "const fallback=" +
      JSON.stringify({ stories: list, config: cfg, losses: read("losses") }) +
      ";\n",
  );
  for (const l of ["en", "tr", "uk"]) {
    const items = list.slice(0, 50).map((s) => {
      const t = s.translations[l] || s.translations.en,
        u = base + "/article/" + s.id + "?lang=" + l,
        img = new URL(s.image, base + "/");
      const type = img.pathname.endsWith(".png")
        ? "png"
        : /\.jpe?g$/i.test(img.pathname)
          ? "jpeg"
          : "webp";
      return (
        "<item><title>" +
        xml(t.title) +
        "</title><link>" +
        u +
        "</link><guid>" +
        u +
        "</guid><pubDate>" +
        new Date(s.publishedAt).toUTCString() +
        "</pubDate><description>" +
        xml(t.deck) +
        "</description><category>" +
        xml(s.desk) +
        '</category><enclosure url="' +
        xml(img.href) +
        '" length="' +
        (s.image.startsWith("media/") ? fs.statSync(s.image).size : 0) +
        '" type="image/' +
        type +
        '"/></item>'
      );
    });
    write(
      l === "en" ? "rss.xml" : "rss-" + l + ".xml",
      prolog +
        '<rss version="2.0"><channel><title>The Kyiv Frontline</title><link>' +
        base +
        "/</link><language>" +
        l +
        "</language><description>Ukraine news</description>" +
        items.join("\n") +
        "</channel></rss>",
    );
  }
  const paths = [
    "/",
    "/about",
    "/editorial-standards",
    "/corrections",
    "/contact",
    "/privacy",
    "/terms",
    "/sitemap",
    "/latest","/radar","/ukraine",...Object.keys(read("regions")).map(k=>"/ukraine/"+k),
    ...desks.map((d) => "/section/" + d.toLowerCase().replaceAll(" ", "-")),
  ];
  write(
    "sitemap.xml",
    prolog +
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">' +
      paths.map((p) => "<url><loc>" + base + p + "</loc></url>").join("") +
      list
        .map((s) => {
          const age = Date.now() - Date.parse(s.publishedAt);
          return (
            "<url><loc>" +
            base +
            "/article/" +
            s.id +
            "</loc><lastmod>" +
            (s.updatedAt || s.publishedAt) +
            "</lastmod>" +
            (age >= 0 && age < 172800000
              ? "<news:news><news:publication><news:name>The Kyiv Frontline</news:name><news:language>en</news:language></news:publication><news:publication_date>" +
                s.publishedAt +
                "</news:publication_date><news:title>" +
                xml(s.translations.en.title) +
                "</news:title></news:news>"
              : "") +
            "</url>"
          );
        })
        .join("\n") +
      "</urlset>",
  );
  fs.mkdirSync("uk", { recursive: true });
  write(
    "uk/rss.xml",
    ukrainianRss(list, {
      site: base,
      imageLength: (image) =>
        typeof image === "string" && image.startsWith("media/") && fs.existsSync(image)
          ? fs.statSync(image).size
          : 0,
    }),
  );
  write(
    "news-sitemap.xml",
    newsSitemap(list, { site: base, allowStaleFallback: true }),
  );
  write("robots.txt", robotsTxt(base));
  return list;
}
if (import.meta.main) console.log(update(process.argv[2]).length, "articles");
