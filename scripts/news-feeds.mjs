export const SITE = "https://thekyivfrontline.com";
export const NEWS_WINDOW_MS = 172800000;
export const FEED_LIMIT = 50;

const UK_DESKS = {
  Kyiv: "Київ",
  "War in Ukraine": "Війна в Україні",
  Defense: "Оборона",
  Energy: "Енергетика",
  Diplomacy: "Дипломатія",
  Economy: "Економіка",
  Technology: "Технології",
  Culture: "Культура",
  Sport: "Спорт",
};

const PROLOG = '<?xml version="1.0" encoding="UTF-8"?>';

export function escapeXml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function storiesFromPayload(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.stories)) return payload.stories;
  return [];
}

export function ukDesk(desk) {
  return UK_DESKS[desk] || desk || "Новини";
}

export function absoluteUrl(path, site = SITE) {
  if (!path) return "";
  try {
    const url = new URL(path, site.replace(/\/$/, "") + "/");
    return url.protocol === "https:" ? url.href : "";
  } catch {
    return "";
  }
}

export function imageType(url) {
  const path = String(url || "").split("?")[0].toLowerCase();
  if (path.endsWith(".png")) return "png";
  if (path.endsWith(".jpg") || path.endsWith(".jpeg")) return "jpeg";
  if (path.endsWith(".gif")) return "gif";
  return "webp";
}

export function rfc822(value) {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date.toUTCString() : "";
}

function ukrainianCopy(story) {
  const uk = story?.translations?.uk;
  if (!uk?.title || !uk?.deck) return null;
  return uk;
}

function storyImage(story, site) {
  const href = absoluteUrl(story?.image, site);
  if (!href) return null;
  return { href, type: imageType(href) };
}

function enclosureXml(image, length = 0) {
  if (!image) return "";
  return (
    '<enclosure url="' +
    escapeXml(image.href) +
    '" length="' +
    (Number(length) || 0) +
    '" type="image/' +
    image.type +
    '"/><media:content url="' +
    escapeXml(image.href) +
    '" medium="image" type="image/' +
    image.type +
    '"/>'
  );
}

function fullText(copy) {
  const parts = [copy.deck, ...(Array.isArray(copy.body) ? copy.body : [])]
    .map((part) => String(part || "").trim())
    .filter(Boolean);
  return parts.map((part) => "<p>" + escapeXml(part) + "</p>").join("");
}

export function ukrainianRss(
  stories,
  { site = SITE, imageLength, limit = FEED_LIMIT } = {},
) {
  const base = site.replace(/\/$/, "");
  const items = [];
  for (const story of storiesFromPayload(stories)) {
    if (items.length >= limit) break;
    const copy = ukrainianCopy(story);
    const published = rfc822(story?.publishedAt);
    if (!copy || !story?.id || !published) continue;
    const link = base + "/article/" + story.id + "?lang=uk";
    const image = storyImage(story, base);
    const length =
      image && typeof imageLength === "function"
        ? imageLength(story.image) || 0
        : 0;
    items.push(
      "<item><title>" +
        escapeXml(copy.title) +
        "</title><link>" +
        escapeXml(link) +
        '</link><guid isPermaLink="true">' +
        escapeXml(link) +
        "</guid><pubDate>" +
        published +
        "</pubDate><category>" +
        escapeXml(ukDesk(story.desk)) +
        "</category><description>" +
        escapeXml(copy.deck) +
        "</description><content:encoded>" +
        fullText(copy) +
        "</content:encoded>" +
        enclosureXml(image, length) +
        "</item>",
    );
  }
  return (
    PROLOG +
    '<rss version="2.0" xmlns:media="https://search.yahoo.com/mrss/" xmlns:content="https://purl.org/rss/1.0/modules/content/"><channel>' +
    "<title>The Kyiv Frontline — Новини України</title>" +
    "<link>" +
    escapeXml(base + "/?lang=uk") +
    "</link>" +
    "<language>uk</language>" +
    "<description>Незалежні новини з Києва та України: оперативні повідомлення, аналітика та щоденні брифінги.</description>" +
    items.join("") +
    "</channel></rss>"
  );
}

export function recentNewsStories(
  stories,
  { now = Date.now(), allowStaleFallback = false, limit = 1000 } = {},
) {
  const list = storiesFromPayload(stories).filter(
    (story) => story?.id && story?.publishedAt && story?.translations?.en?.title,
  );
  const recent = list.filter((story) => {
    const age = now - Date.parse(story.publishedAt);
    return Number.isFinite(age) && age >= 0 && age < NEWS_WINDOW_MS;
  });
  const chosen = recent.length
    ? recent
    : allowStaleFallback
      ? list.slice(0, Math.min(limit, FEED_LIMIT) || FEED_LIMIT)
      : [];
  return chosen.slice(0, limit);
}

export function newsSitemap(
  stories,
  { site = SITE, now = Date.now(), allowStaleFallback = false } = {},
) {
  const base = site.replace(/\/$/, "");
  const urls = recentNewsStories(stories, { now, allowStaleFallback }).map(
    (story) =>
      "<url><loc>" +
      escapeXml(base + "/article/" + story.id) +
      "</loc><news:news><news:publication><news:name>The Kyiv Frontline</news:name><news:language>en</news:language></news:publication><news:publication_date>" +
      escapeXml(story.publishedAt) +
      "</news:publication_date><news:title>" +
      escapeXml(story.translations.en.title) +
      "</news:title></news:news></url>",
  );
  return (
    PROLOG +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">' +
    urls.join("") +
    "</urlset>"
  );
}

export function robotsTxt(site = SITE) {
  const base = site.replace(/\/$/, "");
  return (
    "User-agent: *\nAllow: /\nSitemap: " +
    base +
    "/sitemap.xml\nSitemap: " +
    base +
    "/news-sitemap.xml\n"
  );
}
