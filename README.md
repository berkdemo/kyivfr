# The Kyiv Frontline

Vanilla HTML, CSS and JavaScript. Use Node 24+, curl and Chromium. Playwright Core is a build-only dependency. On Linux with Chromium at /usr/bin/chromium:

```sh
npm ci
node scripts/update-feed.mjs data/stories.json
node scripts/update-losses.mjs
node scripts/build-pages.mjs
python -m http.server 8395 --directory dist
```

Set CHROMIUM to a different Chromium executable if needed. For a new edition, replace the feed argument with a local JSON filename or an HTTPS URL returning an array of articles. No argument revalidates the existing edition. To run the daily sequence with a configured JSON source, use:

```sh
node scripts/update-feed.mjs "$FEED_URL" && node scripts/update-losses.mjs && node scripts/build-pages.mjs
```

Publish the contents of dist at the web root with directory index support. Static hosting needs a fresh build and publish for each edition. There is no background scheduler. Offline use is available by opening the source index.html alongside stories.js and media. Set siteUrl in data/site-config.json before building for another domain. Supply the verified legal entity, editor, city and editorial email before relying on the imprint.

Use data/stories.json as the schema example. Keep the same slug and UTC publishedAt for corrections, and set updatedAt. English is required. Omit unavailable translations for the EN badge. Use slot hero for the main story, latest for the four rails, pick for the four selections and standard for ordinary listings. Optional placement values money, timeline, world, culture and essay fill the existing lower sections. IDs from the old edition use legacyId. The updater merges by slug, preserves earlier articles and writes data/archive/YYYY-MM-DD.json by Kyiv date, the fallback, robots.txt, sitemap.xml and the three RSS feeds. Include local WebP files and rights information with each new article.

The losses command uses the structured russianwarship.rip mirror and the report link. It rejects earlier dates and decreasing totals before writing. If the upstream fails, retain the last verified report and its date.

## Checks

With the local server running and Python Playwright installed:

```sh
node tests/update.mjs
python tests/features.py http://127.0.0.1:8395/
python tests/header.py http://127.0.0.1:8395/
python tests/browser.py http://127.0.0.1:8395/
```

The visual regression fixtures target the original 20-story edition. The pre-renderer outputs a real HTML file for each English article. Language links change translations and metadata in the browser. Crawlers without JavaScript see the English social card.
