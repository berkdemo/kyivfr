# Upgrade Plan for "The Kyiv Frontline" — Zero UI Redesign

## Strict Visual & Structural Constraint
Do **NOT** change the existing UI layout, visual hierarchy, color palette (`#0a1c36`, `#081831`, `#1466c7`, `#ffda33`, `#101c30`), typography (`Georgia` / `Arial` / `fonts.css`), header, Russian losses strip, nav bar, topics bar, hero + latest sidebar grid (`2.13fr 1fr`), 3-column card grid, or footer layout. All upgrades below must fit cleanly inside the existing components and styling (`editorial.css` / inline styles) without breaking responsive breakpoints (`950px`, `760px`, `650px`, `365px`).

---

## 1. Dynamic Data Layer & Live Daily News Feed (Replace Hardcoded `stories.js`)
- Refactor the app to load articles from a structured JSON data file (`data/stories.json`) with a graceful fallback to `stories.js` if offline/local.
- Define a clean, stable article schema:
  - `id` (immutable string slug, e.g. `"kyiv-air-defense-dec-18"` — not just a numeric index)
  - `publishedAt` (ISO-8601 UTC timestamp) and optional `updatedAt` (ISO-8601 UTC timestamp)
  - `desk` (section name matching `sections`), `war` (boolean), `slot` (`"hero" | "latest" | "pick" | "standard"`), `topic`, `kind` (`"Report" | "Analysis" | "Brief" | "Live Update"`)
  - `image` (path or URL), `alt`, `imageCredit` (`{ name, url }`)
  - `source` (`{ name, url }`)
  - `translations`: `{ en: { title, deck, body[] }, tr: { title, deck, body[] }, uk: { title, deck, body[] } }`
- Replace all hardcoded `"17 Dec 2026"` / `"Thursday, December 17, 2026"` strings in `index.html` and `app.js` with dynamic dates derived from the latest edition/article timestamp formatted in `Europe/Kyiv` time (`UTC+2` / `EET`) for the active language (`en`, `tr`, `uk`).
- Add a lightweight Node.js build/update script (`scripts/update-feed.mjs`) that can ingest new items (e.g., from a JSON/RSS source or Telegram channel export/API), deduplicate by slug, validate schema, regenerate `data/stories.json`, `rss.xml`, and `sitemap.xml`, and keep an archive of previous days' stories.

## 2. Automated Russian Combat Losses Bar (`data/losses.json`)
- Move the hardcoded numbers in `.loss` (`Personnel`, `Tanks`, `Artillery`, `Armored`, `Aircraft`, `Helicopters`, `Ships`, `Drones`, daily `+` deltas, date, and Ministry of Defence source URL) into `data/losses.json`.
- Render the `.loss` strip dynamically from `data/losses.json` on load (keeping the current HTML values as SSR/initial fallback so there is zero layout shift).
- Add a small Node.js script (`scripts/update-losses.mjs`) that fetches the latest daily estimates from the official Ukrainian General Staff / MoD source (or `russianwarship.rip` public API as a structured fallback), validates that totals are monotonically non-decreasing, and writes `data/losses.json` with `date`, `sourceUrl`, `totals`, and `deltas`.
- Localize the `.loss` labels, date, and `"Source & notes"` summary/body via `language.js` for `en`, `tr`, and `uk`.

## 3. Full Trilingual Article Content (`EN / TR / UK`)
- Extend `language.js` and `app.js` so switching the `#lang` selector translates **both** UI chrome and article content (`title`, `deck`, `body`, `topic`, `kind`, `alt`, `min read` label, and relative/Kyiv timestamps).
- If a specific article is missing a `tr` or `uk` translation, gracefully fall back to `en` and show a subtle inline badge (e.g., `EN`) instead of breaking or hiding the story.
- Persist language preference in `localStorage` (`kf-language`) AND support `?lang=en|tr|uk` query parameter so shared links open in the intended language without forcing a full page reload (re-render in place instead of `location.reload()`).

## 4. Clean URLs, SEO & `NewsArticle` Structured Data
- Support clean History API paths (`/article/<slug>`, `/section/<slug>`, `/search`, `/saved`, `/about`) with full backward compatibility for existing `#article/...`, `#section/...`, `#q/...` hash links.
- Add a static pre-render / build script (`scripts/build-pages.mjs`) that outputs individual HTML files for each article (`/article/<slug>/index.html`) so static hosting serves real HTTP 200 pages with proper metadata instead of a single SPA shell.
- Dynamically update `document.title`, `<meta name="description">`, and `<link rel="canonical">` on route changes.
- Inject valid `application/ld+json` (`NewsArticle` schema for articles, `NewsMediaOrganization` schema for home/about) with `headline`, `datePublished`, `dateModified`, `inLanguage`, `image`, and `publisher`.
- Auto-generate `sitemap.xml` (including `<news:news>` sitemap tags for recent stories) and `robots.txt` during build.

## 5. Social Sharing Preview Cards (Open Graph & Twitter Cards)
- In the pre-rendered article HTML files and `index.html`, include complete Open Graph (`og:type`, `og:site_name`, `og:title`, `og:description`, `og:image`, `og:url`, `article:published_time`, `article:section`) and Twitter Card (`twitter:card="summary_large_image"`, `twitter:title`, `twitter:description`, `twitter:image`) tags so links shared on Telegram, X, and WhatsApp render rich preview cards with the exact article headline and cover image.

## 6. RSS / Atom Feed (`/rss.xml`)
- Generate a valid RSS 2.0 feed at `/rss.xml` (plus language-specific `/rss-tr.xml` and `/rss-uk.xml` if needed) containing the latest 50 stories with `<title>`, `<link>`, `<guid>`, `<pubDate>`, `<description>`, `<category>`, and `<enclosure>` cover image.
- Add `<link rel="alternate" type="application/rss+xml" title="The Kyiv Frontline RSS" href="/rss.xml">` to `<head>` and a subtle RSS link in the footer's "For readers" column.

## 7. Official Media Imprint / Masthead (`#about` & Footer)
- Expand the existing `About this edition` view (keeping its exact editorial typography and layout) with a structured, Ukraine Media Law–ready Imprint / Masthead block using configurable placeholders in `data/site-config.json`:
  - Publisher / Legal entity (FOP / TOV name)
  - Editor-in-Chief / Editorial team
  - Registered city & contact email (`editorial@...`)
  - Official Telegram channel (`https://t.me/kyivfrontline`)
  - Editorial standards, sourcing policy, and corrections policy
- Localize all imprint headings and policy copy into `en`, `tr`, and `uk`.

## 8. Persistent Saved Stories (Fix Daily-Key Bug)
- Replace the date-hardcoded `localStorage` key `"reading-20261217"` in `app.js` with a permanent versioned key (`"kf-saved-stories-v1"`).
- Store saved items by immutable string `slug` (plus lightweight fallback snapshot `{ id, title, desk, publishedAt }` so bookmarked stories remain listed even if rotated out of the active front-page JSON).
- Add a clean `"Clear all"` action on the `#saved` page (localized in `en/tr/uk`).

## 9. One-Click Article Share Actions
- Next to the existing `Copy link` button on article pages, add minimal icon/text share buttons matching the existing button style for:
  - **Telegram** (`https://t.me/share/url?url=...&text=...`)
  - **X** (`https://x.com/intent/tweet?url=...&text=...`)
  - **WhatsApp** (`https://wa.me/?text=...`)
- Use the native `navigator.share` API as an optional enhancement on mobile devices when available.

## 10. Instant Search, Section/Date Filters & Diacritic-Insensitive Matching
- Upgrade `#search` so results update live as the user types (debounced ~150ms) instead of requiring a manual submit.
- Normalize strings with Unicode NFD + diacritic stripping and Turkish/Cyrillic case folding (`toLocaleLowerCase`) so queries like `kiyiv`, `Kıyiv`, `Київ`, `enerji`, `ab uyeligi` match reliably across titles, decks, topics, and body text.
- Add minimal, UI-consistent inline filter chips inside `#search` for filtering by **Section** (`All`, `War in Ukraine`, `Kyiv`, `Defense`, etc.) and sorting (**Newest** vs **Relevance**).
- Keep `#q/<query>` deep links working and sync the input field with the URL.

## 11. Reading Experience & Keyboard Shortcuts
- Add a subtle `2px` top reading progress bar (`#ffda33` over `#0a1c36`) visible only on article pages, updated passively via `requestAnimationFrame` on scroll.
- On articles where `updatedAt` is newer than `publishedAt`, display a clean `"Updated HH:MM Kyiv"` indicator right inside the existing `.meta` line.
- Add non-intrusive keyboard shortcuts (disabled when focus is inside an `<input>`, `<textarea>`, or `<select>`):
  - `/` opens `#search` and focuses the search box
  - `Esc` closes the `<dialog>` menu or clears active search focus

## 12. Performance, Stability & Custom-Domain Readiness
- Add `fetchpriority="high"` and `decoding="async"` on the `.hero` image, and explicit `width` / `height` attributes on all card and article images to eliminate Cumulative Layout Shift (CLS).
- Add an `onerror` fallback on article images (`media/fallback.webp`) so a missing image never renders a broken icon.
- Move the base site URL into `data/site-config.json` (`siteUrl`, e.g. `https://kyivfrontline.com`) so canonical URLs, OG tags, RSS, and `sitemap.xml` work seamlessly as soon as the custom domain is connected.

---

## Deliverables & Verification
1. Keep the codebase vanilla HTML/CSS/JS + lightweight Node.js scripts (no heavy frontend framework rewrite).
2. Verify all 3 languages (`en`, `tr`, `uk`), all routes (clean URLs + legacy `#` hashes), mobile and desktop layouts, keyboard navigation, and `localStorage` persistence.
3. Confirm with a visual side-by-side check that the homepage, section page, article page, losses bar, and footer look visually identical to the current design.
4. Provide a concise README listing the exact commands to update stories, update Russian losses, and run the static build (`rss.xml`, `sitemap.xml`, pre-rendered article pages).
