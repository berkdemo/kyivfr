import assert from "node:assert/strict";
import fs from "node:fs";
import {
  newsSitemap,
  recentNewsStories,
  robotsTxt,
  ukrainianRss,
} from "../scripts/news-feeds.mjs";

const now = Date.parse("2026-12-22T20:00:00Z");
const recent = {
  id: "recent-uk-story",
  publishedAt: "2026-12-22T18:00:00Z",
  desk: "Kyiv",
  image: "media/photo-3.webp",
  translations: {
    en: {
      title: "Recent English title",
      deck: "Recent English deck.",
      body: ["Recent English body."],
    },
    uk: {
      title: "Свіжий український заголовок",
      deck: "Свіжий український лід.",
      body: ["Свіжий український текст."],
    },
  },
};
const stale = {
  ...recent,
  id: "stale-story",
  publishedAt: "2026-12-18T03:54:08Z",
  translations: {
    en: { title: "Stale English title", deck: "Stale deck.", body: ["Body."] },
    uk: {
      title: "Застарілий заголовок",
      deck: "Застарілий лід.",
      body: ["Текст."],
    },
  },
};
const englishOnly = {
  ...recent,
  id: "english-only",
  translations: { en: recent.translations.en },
};

const rss = ukrainianRss([recent, englishOnly, stale], {
  imageLength: () => 188366,
});
assert.match(rss, /^<\?xml version="1.0" encoding="UTF-8"\?>/);
assert.match(
  rss,
  /<rss version="2.0" xmlns:media="https:\/\/search\.yahoo\.com\/mrss\/"/,
);
assert.match(rss, /<title>The Kyiv Frontline — Новини України<\/title>/);
assert.match(rss, /<link>https:\/\/thekyivfrontline.com\/\?lang=uk<\/link>/);
assert.match(rss, /<language>uk<\/language>/);
assert.match(rss, /<description>Незалежні новини з Києва та України/);
assert.match(rss, /<title>Свіжий український заголовок<\/title>/);
assert.match(
  rss,
  /<link>https:\/\/thekyivfrontline.com\/article\/recent-uk-story\?lang=uk<\/link>/,
);
assert.match(
  rss,
  /<guid isPermaLink="true">https:\/\/thekyivfrontline.com\/article\/recent-uk-story\?lang=uk<\/guid>/,
);
assert.match(rss, /<pubDate>Tue, 22 Dec 2026 18:00:00 GMT<\/pubDate>/);
assert.match(rss, /<category>Київ<\/category>/);
assert.match(rss, /<description>Свіжий український лід\.<\/description>/);
assert.match(
  rss,
  /<enclosure url="https:\/\/thekyivfrontline.com\/media\/photo-3\.webp" length="188366" type="image\/webp"\/>/,
);
assert.match(
  rss,
  /<media:content url="https:\/\/thekyivfrontline.com\/media\/photo-3\.webp" medium="image" type="image\/webp"\/>/,
);
assert.equal(rss.includes("english-only"), false);
assert.equal((rss.match(/<item>/g) || []).length, 2);

const liveSitemap = newsSitemap([recent, stale], { now, allowStaleFallback: false });
assert.match(
  liveSitemap,
  /<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9" xmlns:news="http:\/\/www\.google\.com\/schemas\/sitemap-news\/0\.9">/,
);
assert.match(
  liveSitemap,
  /<loc>https:\/\/thekyivfrontline.com\/article\/recent-uk-story<\/loc>/,
);
assert.match(liveSitemap, /<news:name>The Kyiv Frontline<\/news:name>/);
assert.match(liveSitemap, /<news:language>en<\/news:language>/);
assert.match(
  liveSitemap,
  /<news:publication_date>2026-12-22T18:00:00Z<\/news:publication_date>/,
);
assert.match(liveSitemap, /<news:title>Recent English title<\/news:title>/);
assert.equal(liveSitemap.includes("stale-story"), false);
assert.equal(recentNewsStories([recent, stale], { now }).length, 1);

const fallbackSitemap = newsSitemap([stale], { now, allowStaleFallback: true });
assert.match(fallbackSitemap, /stale-story/);
assert.equal(
  newsSitemap([stale], { now, allowStaleFallback: false }).includes("<url>"),
  false,
);

assert.equal(
  robotsTxt(),
  "User-agent: *\nAllow: /\nSitemap: https://thekyivfrontline.com/sitemap.xml\nSitemap: https://thekyivfrontline.com/news-sitemap.xml\n",
);

const robots = fs.readFileSync("robots.txt", "utf8");
assert.match(
  robots,
  /Sitemap: https:\/\/thekyivfrontline.com\/sitemap.xml\nSitemap: https:\/\/thekyivfrontline.com\/news-sitemap.xml\n/,
);

const html = fs.readFileSync("index.html", "utf8");
assert.match(
  html,
  /<link rel="alternate" type="application\/rss\+xml" title="The Kyiv Frontline RSS" href="\/rss.xml">/,
);
assert.match(
  html,
  /<link rel="alternate" type="application\/rss\+xml" title="The Kyiv Frontline \(Українською\)" href="\/uk\/rss.xml">/,
);

if (fs.existsSync("uk/rss.xml")) {
  const builtRss = fs.readFileSync("uk/rss.xml", "utf8");
  assert.match(builtRss, /<rss version="2.0"/);
  assert.match(builtRss, /<language>uk<\/language>/);
  assert.match(builtRss, /<guid isPermaLink="true">/);
}
if (fs.existsSync("news-sitemap.xml")) {
  const builtNews = fs.readFileSync("news-sitemap.xml", "utf8");
  assert.match(builtNews, /xmlns:news="http:\/\/www\.google\.com\/schemas\/sitemap-news\/0\.9"/);
  assert.match(builtNews, /<news:name>The Kyiv Frontline<\/news:name>/);
}

console.log("feed checks passed");
