;(() => {
  if (window.__tkfConsent || window.prebuilding) return;
  if (!/^((www)\.)?thekyivfrontline\.com$/.test(location.hostname)) return;
  window.__tkfConsent = true;
  const key = "tkf.analytics.v1",
    id = "G-BX3Q1R31FL";
  let choice;
  try {
    choice = localStorage.getItem(key);
  } catch {}
  const copy = () => {
    const lang = document.documentElement.lang || "en";
    if (lang === "tr")
      return {
        title: "Kitle ölçümü",
        body: "Ziyaretleri ölçmek için Google Analytics çerezlerini kullanabilir miyiz? Tercihinizi daha sonra alt bilgiden değiştirebilirsiniz.",
        decline: "Reddet",
        accept: "Kabul et",
        pref: "Analitik tercihleri",
      };
    if (lang === "uk")
      return {
        title: "Вимірювання аудиторії",
        body: "Чи можна використовувати файли cookie Google Analytics, щоб вимірювати відвідування? Вибір можна змінити внизу сторінки.",
        decline: "Відхилити",
        accept: "Прийняти",
        pref: "Налаштування аналітики",
      };
    return {
      title: "Audience measurement",
      body: "We use privacy-preserving visit counts. May we also use Google Analytics cookies to measure visits and reading time? You can change this later in the footer.",
      decline: "Decline",
      accept: "Accept",
      pref: "Analytics preferences",
    };
  };
  function enable() {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () {
      window.dataLayer.push(arguments);
    };
    window.gtag("consent", "default", {
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      analytics_storage: "granted",
    });
    window.gtag("js", new Date());
    window.gtag("config", id, {
      allow_google_signals: false,
      allow_ad_personalization_signals: false,
      page_location: location.origin + location.pathname,
    });
    const script = document.createElement("script");
    script.async = true;
    script.src = "https://www.googletagmanager.com/gtag/js?id=" + id;
    document.head.append(script);
  }
  function dismiss(box) {
    box.remove();
    document.body.classList.remove("consent-open");
  }
  function showBanner() {
    document.querySelector(".tkf-consent")?.remove();
    const t = copy();
    const box = document.createElement("aside");
    box.className = "tkf-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-label", t.title);
    box.innerHTML =
      '<div class="tkf-consent-inner"><div><strong>' +
      t.title +
      "</strong><p>" +
      t.body +
      '</p></div><div class="tkf-consent-actions"></div></div>';
    const actions = box.querySelector(".tkf-consent-actions");
    for (const [label, value, primary] of [
      [t.decline, "no", false],
      [t.accept, "yes", true],
    ]) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      if (primary) b.className = "primary";
      b.onclick = () => {
        try {
          localStorage.setItem(key, value);
        } catch {}
        dismiss(box);
        if (value === "yes") enable();
        else if (choice === "yes") {
          window["ga-disable-" + id] = true;
          for (const c of document.cookie.split(";")) {
            const n = c.split("=")[0].trim();
            if (/^_ga($|_)/.test(n))
              for (const d of ["", ";domain=thekyivfrontline.com"])
                document.cookie = n + "=;Max-Age=0;path=/" + d;
          }
          location.reload();
        }
        choice = value;
      };
      actions.append(b);
    }
    document.body.append(box);
    document.body.classList.add("consent-open");
  }
  function start() {
    const pref = document.createElement("button");
    pref.type = "button";
    pref.className = "tkf-consent-pref";
    pref.textContent = copy().pref;
    pref.onclick = showBanner;
    function mount() {
      const footer = document.querySelector("footer .rbottom .wrap > div") || document.querySelector("footer") || document.body;
      if (pref.parentNode !== footer) footer.append(pref);
    }
    mount();
    new MutationObserver(mount).observe(document.body, {
      childList: true,
      subtree: true,
    });
    if (choice === "yes") enable();
    else if (
      !choice &&
      !navigator.globalPrivacyControl &&
      navigator.doNotTrack !== "1"
    )
      showBanner();
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", start);
  else start();
})();
if(location.protocol!=='file:'&&!document.querySelector("base")){const b=document.createElement('base');b.href='/';document.head.prepend(b)}
const main = document.querySelector("main"),
  menu = document.querySelector("dialog");
const sections = [
  "Home",
  "War in Ukraine",
  "Kyiv",
  "Defense",
  "Energy",
  "Diplomacy",
  "Economy",
  "Technology",
  "Culture",
  "Sport",
];
const infoRoutes = {
  "editorial-standards": "Editorial standards",
  corrections: "Corrections",
  contact: "Contact",
  privacy: "Privacy policy",
  terms: "Terms of use",
  sitemap: "Sitemap",
};
const slug = (x) => x.toLowerCase().replaceAll(" ", "-");
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
function safe(v) {
  return /^https:\/\//.test(v) ? esc(v) : "#";
}
const dateFmt = (v, options) =>
  new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang, {
    timeZone: "Europe/Kyiv",
    ...options,
  }).format(new Date(v));
const day = (v) =>
  dateFmt(v, { day: "numeric", month: "short", year: "numeric" });
const clock = (v) =>
  dateFmt(v, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const dateKey = (v) =>
  new Date(v).toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
const url = (c) => (c === "Home" ? "#" : "#section/" + encodeURIComponent(c));
const href = (s) => "/article/"+s.id+(lang==="en"?"":"?lang="+lang);
const desk = (c) =>
  latest.filter(
    (s) =>
      s.desk === c ||
      (c === "War in Ukraine" && s.war) ||
      (c === "Sport" && (s.topicKey === "Sport" || s.topic === "Sport")),
  );
const templates = [...document.querySelectorAll("header,.topics,footer")].map(
  (node) => [node, node.innerHTML],
);
let payload,
  latest,
  lookup,
  saved = [],
  edition,
  route,
  searchTimer;
const savedKey = "kf-saved-stories-v1";
const snapshot = (s) => ({
  id: s.id,
  title: s.rawTitle,
  desk: s.desk,
  publishedAt: s.publishedAt,
});
function persist() {
  try {
    localStorage.setItem(savedKey, JSON.stringify(saved));
    return true;
  } catch {
    return false;
  }
}
function prepare() {
  latest = payload.stories
    .filter(
      (s) =>
        !/^ukraine-daily-/.test(s.id) &&
        !/^Ukraine news review\b/i.test(s.translations?.en?.title || ""),
    )
    .map((s) => {
      const t = s.translations[lang] || s.translations.en;
      const fallback = !s.translations[lang];
      return {
        ...s,
        rawTitle: t.title,
        original: t,
        fallback,
        title:
          esc(t.title) + (fallback ? ' <small class="tag">EN</small>' : ""),
        deck: esc(t.deck),
        body: t.body.map(esc),
        alt: esc(t.alt || s.alt),
        topicKey: s.topic,
        topic: esc(t.topic || s.topic),
        kindKey: s.kind,
        kind: tr(s.kind === "Report" ? "News" : s.kind),
        time: clock(s.publishedAt),
        originalURL:s.source.url,publisher: esc(s.source.name),
        source: safe(s.source.url),
        photo: safe(s.imageCredit.url),
        author: esc(s.imageCredit.name),
      };
    })
    .sort((a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt));
  edition = latest[0]?.publishedAt || new Date().toISOString();
  lookup = new Map();
  for (const s of latest) {
    lookup.set(s.id, s);
    if (s.legacyId) lookup.set(String(s.legacyId), s);
  }
  const used = new Set();
  const take = (name, match) => {
    const s = latest.find((x) => !used.has(x) && match(x));
    if (s) {
      used.add(s);
      s.position = name;
    }
  };
  // Home rule: the lead is the day's top story; the four side slots are Ukraine and world
  // news (never sport), each with a real photo.
  const photo = (x) => hasPhoto(x);
  const daily = (x) =>
    /^ukraine-daily-/.test(x.id) ||
    /^Ukraine news review\b/i.test(x.rawTitle || x.translations?.en?.title || "");
  const news = (x) => x.desk !== "Sport" && x.topicKey !== "Sport";
  // The lead is never without a photo while any news story has one: if the top story has none,
  // the next most important story with a photo leads.
  const noLead = () => !latest.some((x) => x.position === "lead");
  take("lead", (x) => x.slot === "hero" && photo(x) && !daily(x));
  if (noLead()) {
    const now = Date.parse(edition);
    const next = latest
      .filter((x) => news(x) && photo(x) && !daily(x))
      .sort((p, q) => newsWeight(q, now) - newsWeight(p, now))[0];
    take("lead", (x) => x === next);
  }
  if (noLead()) take("lead", (x) => x.slot === "hero" && !daily(x));
  if (!latest.some((x) => x.position === "lead"))
    take("lead", (x) => !daily(x));
  const rails = ["left1", "right1", "left2", "right2"];
  for (const position of rails)
    take(position, (x) => x.slot === "latest" && news(x) && photo(x) && !daily(x));
  const home = ["War in Ukraine", "Defense", "Diplomacy", "Energy", "Economy", "Kyiv"];
  for (const match of [
    (x) => home.includes(x.desk) && photo(x) && !daily(x),
    (x) => news(x) && photo(x) && !daily(x),
    (x) => news(x),
  ])
    for (const position of rails)
      if (!latest.some((x) => x.position === position)) take(position, match);
  for (const x of latest)
    if (!used.has(x))
      x.position = x.slot === "pick" ? "pick" : x.placement || "standard";
}
const slot = (name) =>
  latest
    .filter((x) => x.position === name)
    .slice(0, name === "timeline" ? 3 : name === "world" ? 2 : 4);
function loadSaved() {
  try {
    const existing = localStorage.getItem(savedKey);
    if (existing) {
      saved = JSON.parse(existing).filter(
        (s) =>
          typeof s?.id === "string" &&
          typeof s.title === "string" &&
          typeof s.desk === "string" &&
          Number.isFinite(Date.parse(s.publishedAt)),
      );
      return;
    }
    for (const key of Object.keys(localStorage).filter((k) =>
      /^reading-\d{8}$/.test(k),
    )) {
      for (const id of JSON.parse(localStorage.getItem(key))) {
        const s = lookup.get(String(id));
        if (s && !saved.some((x) => x.id === s.id)) saved.push(snapshot(s));
      }
    }
    if (saved.length) persist();
  } catch {
    saved = [];
  }
}
function links(c) {
  return sections

    .map(
      (x) =>
        '<a href="' +
        url(x) +
        '" ' +
        (c === x ? 'class="active" aria-current="page"' : "") +
        ">" +
        x +
        "</a>",
    )
    .join("") + '<a class="radar-link '+(route==='radar'?'active':'')+'" href="/radar">Live Radar</a>';
}
function populateMenu() {
  menu.setAttribute("aria-label", "Sections");
  menu.innerHTML =
    '<div class="flex"><b>Sections</b><button aria-label="Close menu" style="font-size:30px">×</button></div>' +
    '<a href="/ukraine">'+hub.label()+'</a>' + links(null) +
    '<a href="#latest">Latest news</a><a href="#saved">Saved stories</a><a href="#about">About this edition</a>';
  menu.onclick = (e) => {
    if (e.target.closest("button,a")) menu.close();
  };
}
// The feed draws a card with the headline on it when it finds no photo. The page prints the
// headline itself, so that card is not a photo here.
function isGraphic(s) {
  return (
    s?.photoCredit?.kind === "editorial-graphic" ||
    /editorial graphic/i.test(s?.imageCredit?.name || "")
  );
}
function hasPhoto(s) {
  if (isGraphic(s)) return false;
  const img = typeof s === "string" ? s : s?.image || s?.img || "";
  if (!img || typeof img !== "string") return false;
  if (/fallback\.webp$/i.test(img) || /^media\/photo-[^/?#]+\.webp(?:[?#].*)?$/i.test(img))
    return false;
  return /^(https:\/\/|media\/)/.test(img);
}
function pic(s, lazy = true) {
  if (!s || !hasPhoto(s)) return "";
  const src = esc(s.image);
  return (
    '<img decoding="async" ' +
    (lazy ? 'loading="lazy"' : 'fetchpriority="high"') +
    ' width="' +
    (Number(s.width) || 960) +
    '" height="' +
    (Number(s.height) || 540) +
    '" sizes="' +
    (lazy ? "(max-width:760px) 92vw, 400px" : "(max-width:760px) 92vw, 800px") +
    '" alt="' +
    esc(s.alt) +
    '" src="' +
    src +
    '" onerror="this.remove()">'
  );
}
function tag(s) {
  const tone =
    ((s.war && (s.desk === "War in Ukraine" || s.desk === "Defense")) ||
    s.kindKey === "Live Update")
      ? " kicker-war"
      : s.kindKey === "Analysis"
        ? " kicker-analysis"
        : " kicker-brief";
  return (
    '<span class="tag' +
    tone +
    '">' +
    (s.war && (s.desk === "War in Ukraine" || s.desk === "Defense")
      ? tr("War") + " · "
      : "") +
    s.topic +
    " · " +
    s.kind +
    "</span>"
  );
}
function stamp(s) {
  const mins = Math.ceil(
    [s.deck, ...s.body].join(" ").split(/\s+/).length / 210,
  );
  const updated =
    Date.parse(s.updatedAt) > Date.parse(s.publishedAt)
      ? " · " + tr("Updated") + " " + clock(s.updatedAt) + " " + tr("Kyiv")
      : "";
  const date =
    dateKey(s.publishedAt) !== dateKey(edition) && route !== "article"
      ? day(s.publishedAt) + " "
      : "";
  return (
    '<span class="meta"><time datetime="' +
    esc(s.publishedAt) +
    '">' +
    date +
    s.time +
    " " +
    tr("Kyiv") +
    "</time> · " +
    mins +
    " " +
    tr("min read") +
    updated +
    "</span>"
  );
}
const rows = (list) =>
  list
    .map(
      (s) =>
        '<div class="news"><a href="' +
        href(s) +
        '"><time>' +
        (dateKey(s.publishedAt) === dateKey(edition)
          ? s.time
          : day(s.publishedAt)) +
        "</time><span>" +
        s.title +
        "<small>" +
        tr(s.desk) +
        " · " +
        s.kind +
        "</small></span></a>" +
        shareBar(s) +
        "</div>",
    )
    .join("");
const card = (s, photo = true) => {
  if (!s) return "";
  const show = photo && hasPhoto(s);
  return (
    '<div class="brief' +
    (show ? "" : " no-photo") +
    '"><a href="' +
    href(s) +
    '">' +
    (show ? pic(s) : "") +
    tag(s) +
    "<h3>" +
    s.title +
    "</h3>" +
    (!show && s.deck ? "<p>" + s.deck + "</p>" : "") +
    stamp(s) +
    "</a>" +
    shareBar(s) +
    "</div>"
  );
};
const bar = (name, target, label = "View all") =>
  '<div class="bar"><h2>' +
  name +
  '</h2><a href="' +
  target +
  '">' +
  label +
  " →</a></div>";
const spread = (s) =>
  !s
    ? ""
    : '<article class="spread' +
      (hasPhoto(s) ? "" : " no-photo") +
      '"><a href="' +
      href(s) +
      '">' +
      pic(s) +
      "<div>" +
      tag(s) +
      "<h3>" +
      s.title +
      "</h3><p>" +
      s.deck +
      "</p>" +
      stamp(s) +
      "</div></a>" +
      shareBar(s) +
      "</article>";
function home() {
  const lead = slot("lead")[0];
  const rail = (side) =>
    '<div class="rail ' +
    side +
    '">' +
    [1, 2].map((n) => card(slot(side + n)[0])).join("") +
    "</div>";
  return (
    '<div class="lead"><article class="feature' +
    (hasPhoto(lead) ? "" : " no-photo") +
    '"><a href="' +
    href(lead) +
    '">' +
    pic(lead, false) +
    "<div>" +
    tag(lead) +
    "<h1>" +
    lead.title +
    "</h1><p>" +
    lead.deck +
    "</p>" +
    stamp(lead) +
    "</div></a>" +
    shareBar(lead) +
    "</article>" +
    rail("left") +
    rail("right") +
    "</div>" +
    mostRead() +
    newsroom()
  );
}
// Rule for "Most read" and "Editors' picks": important stories from the last day, each with a
// real photo, never sport, nothing already placed on the page and no near-repeats of it.
const PLACED = /^(lead|left|right|mostread|editors)/;
const DESK_WEIGHT = {
  "War in Ukraine": 4,
  Defense: 3,
  Diplomacy: 3,
  Energy: 2,
  Economy: 2,
  Kyiv: 2,
  Technology: 1,
};
const BIG_NEWS = [
  [5, /\b(ceasefire|peace (deal|talks|plan)|nuclear|invasion|martial law)\b/i],
  [4, /\b(kill(s|ed)?|dead|deaths?|dies|died|casualties|massive|blackouts?)\b/i],
  [3, /\b(injur(es?|ed)|wounded|strikes?|attacks?|missiles?|drones?|explosions?|destroy(s|ed)?)\b/i],
  [3, /\b(zelensk\w*|trump|putin|nato|sanctions?|security guarantees|outages?)\b/i],
  [2, /\b(billion|imf|european (union|commission)|eu|parliament|rada|ambassadors?)\b/i],
];
function newsWeight(s, now) {
  const title = s.translations?.en?.title || s.rawTitle || "";
  const hours = Math.max(0, now - Date.parse(s.publishedAt)) / 36e5;
  return (
    BIG_NEWS.reduce((sum, [points, words]) => sum + (words.test(title) ? points : 0), 0) +
    (DESK_WEIGHT[s.desk] || 0) +
    (s.slot === "hero" ? 6 : s.slot === "latest" || s.slot === "pick" ? 4 : 0) -
    hours / 4
  );
}
function pickImportant(size, perDesk) {
  const now = Date.parse(edition);
  const sport = (s) => s.desk === "Sport" || s.topicKey === "Sport";
  const words = (s) =>
    new Set((s.translations?.en?.title || s.rawTitle || "").toLowerCase().match(/[a-z]{5,}/g));
  const top = latest.filter((s) => PLACED.test(s.position));
  const ranked = latest
    .filter((s) => !top.includes(s) && !sport(s) && !/^ukraine-daily-/.test(s.id))
    .map((s) => ({ s, weight: newsWeight(s, now) }))
    .sort((a, b) => b.weight - a.weight)
    .map((x) => x.s);
  const list = [];
  const add = (match, strict) => {
    for (const s of ranked) {
      if (list.length === size) return;
      if (list.includes(s) || !match(s)) continue;
      const mine = words(s);
      const repeat = [...top, ...list].some(
        (x) => x.image === s.image || [...words(x)].filter((w) => mine.has(w)).length > 2,
      );
      if (strict && (repeat || list.filter((x) => x.desk === s.desk).length >= perDesk)) continue;
      list.push(s);
    }
  };
  add((s) => hasPhoto(s) && now - Date.parse(s.publishedAt) < 864e5, true);
  add((s) => hasPhoto(s), true);
  add((s) => hasPhoto(s), false);
  add(() => true, false);
  return list;
}
function mostRead() {
  const list = pickImportant(5, 2);
  // The desks below skip these, so a story is not shown twice.
  for (const s of list) s.position = "mostread";
  if (!list.length) return "";
  return (
    '<aside class="mostread" aria-label="' +
    esc(tr("Most read")) +
    '"><h2>' +
    tr("Most read") +
    "</h2><ol>" +
    list
      .map(
        (s, i) =>
          '<li><a href="' +
          href(s) +
          '">' +
          pic(s) +
          "<span>" +
          (i + 1) +
          "</span><b>" +
          s.title +
          "</b><small>" +
          s.time +
          " " +
          tr("Kyiv") +
          "</small></a></li>",
      )
      .join("") +
    "</ol></aside>"
  );
}
function latestPage() {
  const desks = ["All", ...sections.slice(1)];
  return (
    '<nav class="wire-filters" aria-label="' +
    esc(tr("Filter by desk")) +
    '">' +
    desks
      .map(
        (desk, i) =>
          '<button type="button" data-desk="' +
          esc(desk) +
          '"' +
          (i === 0 ? ' aria-pressed="true"' : ' aria-pressed="false"') +
          ">" +
          esc(desk === "All" ? tr("All") : tr(desk === "War in Ukraine" ? "War" : desk)) +
          "</button>",
      )
      .join("") +
    '</nav><div class="latest-wire" id="wireList">' +
    rows(latest) +
    "</div>"
  );
}
function article(s) {
  const sportStory = (x) =>
    x.desk === "Sport" || x.topicKey === "Sport" || x.topic === "Sport";
  const related = latest.filter(
    (x) => x !== s && (sportStory(s) || !sportStory(x)),
  );
  const score = (x) =>
    8 * (x.desk === s.desk) +
    4 * (x.topic === s.topic) +
    Number((x.war && s.war) || x.kind === s.kind);
  const takeaways = s.body
    .filter((x) => typeof x === "string" && !x.startsWith("##") && !x.startsWith("> "))
    .slice(0, 3);
  
  return (
    '<article><a class="region" href="' +
    url(s.desk) +
    '">' +
    tr(s.desk) +
    " →</a> " +
    tag(s) +
    "<h1>" +
    s.title +
    '</h1><p class="deck">' +
    s.deck +
    "</p>" +
    '<p class="article-meta">' +
    stamp(s) +
    " · " +
    day(s.publishedAt) +
    "</p>" +
    (takeaways.length
      ? '<aside class="glance"><h2>' +
        tr("At a glance") +
        "</h2><ul>" +
        takeaways.map((x) => "<li>" + x + "</li>").join("") +
        "</ul></aside>"
      : "") +
    '<div class="actions"><button id="save"></button><button id="size" aria-pressed="false">Larger text</button>' +
    shareBar(s, true) +
    "</div>" +
    (hasPhoto(s) ? pic(s, false) + photoCaption(s) : "") +
    '<div class="copy">' +
    s.body
      .map((x) =>
        x.startsWith("##") ? "<h2>"+x.slice(2)+"</h2>"+(x.startsWith("##Ukraine’s front pages")?chartFigure(s):"") : typeof x === "string"
          ? x.startsWith("> ")
            ? "<blockquote>" + x.slice(2) + "</blockquote>"
            : "<p>" + x + "</p>"
          : "<h2>" + x.heading + "</h2>",
      )
      .join("") +
    "</div>" +
    '<aside class="followbox"><b>' +
    tr("Follow The Kyiv Frontline") +
    "</b><p>" +
    tr("Reporting from Kyiv, with live air-alert and power-outage monitoring.") +
    '</p><a href="https://t.me/thekyivfrontline" target="_blank" rel="noopener noreferrer">Telegram · @thekyivfrontline</a></aside>' +
    references({ ...s, source: { name: s.publisher, url: s.originalURL } }) +
    '</article><section class="related"><h2>' +
    tr("Related coverage") +
    "</h2><div class=\"related-grid\">" +
    related
      .sort((a, b) => score(b) - score(a))
      .slice(0, 3)
      .map((x) => card(x))
      .join("") +
    "</div></section>"
  );
}
function archive(c, topic) {
  const list = desk(c);
  topic = list.find((x) => x.topicKey === topic)?.topic || topic;
  const topics = ["", ...new Set(list.map((s) => s.topic))].slice(0, 14);
  const chips =
    topics.length < 3
      ? ""
      : '<nav class="sf-tabs" aria-label="' +
        esc(tr(c)) +
        '">' +
        topics
          .map(
            (t) =>
              "<a " +
              (t === topic ? 'aria-current="page"' : "") +
              ' href="' +
              url(c) +
              (t
                ? "/" +
                  encodeURIComponent(list.find((x) => x.topic === t).topicKey)
                : "") +
              '">' +
              (t || tr("All")) +
              "</a>",
          )
          .join("") +
        "</nav>";
  const visible = list.filter((s) => !topic || s.topic === topic);
  if (!visible.length) return '<a href="' + url(c) + '">Return to section</a>';
  const withPhoto = visible.filter((s) => hasPhoto(s));
  const lead = withPhoto[0] || visible[0];
  const rest = visible.filter((s) => s !== lead);
  const side = rest.slice(0, 3),
    grid = rest.slice(3, 11),
    more = rest.slice(11);
  const when = (s) =>
    dateKey(s.publishedAt) === dateKey(edition) ? s.time : day(s.publishedAt);
  const compact = (s) =>
    '<div class="sf-mini news' +
    (hasPhoto(s) ? "" : " no-photo") +
    '"><a href="' +
    href(s) +
    '"><span><small>' +
    esc(s.topic) +
    "</small><b>" +
    s.title +
    "</b><time>" +
    when(s) +
    "</time></span>" +
    pic(s) +
    "</a>" +
    shareBar(s) +
    "</div>";
  const tile = (s) =>
    '<article class="sf-tile news' +
    (hasPhoto(s) ? "" : " no-photo") +
    '"><a href="' +
    href(s) +
    '">' +
    pic(s) +
    "<small>" +
    esc(s.topic) +
    "</small><b>" +
    s.title +
    "</b><time>" +
    when(s) +
    "</time></a>" +
    shareBar(s) +
    "</article>";
  const line = (s) =>
    '<div class="sf-line news"><a href="' +
    href(s) +
    '"><time>' +
    when(s) +
    "</time><span><b>" +
    s.title +
    "</b><small>" +
    esc(s.topic) +
    " · " +
    esc(s.publisher || "") +
    "</small></span></a>" +
    shareBar(s) +
    "</div>";
  return (
    chips +
    '<section class="sf-top"><article class="sf-lead news' +
    (hasPhoto(lead) ? "" : " no-photo") +
    '"><a href="' +
    href(lead) +
    '">' +
    pic(lead, false) +
    "<span><small>" +
    esc(lead.topic) +
    " · " +
    esc(lead.kind) +
    "</small><b>" +
    lead.title +
    "</b><em>" +
    lead.deck +
    "</em><time>" +
    when(lead) +
    " " +
    tr("Kyiv") +
    "</time></span></a>" +
    shareBar(lead) +
    "</article><div class=\"sf-side\">" +
    side.map(compact).join("") +
    "</div></section>" +
    (grid.length
      ? '<h2 class="sf-h">' +
        tr("More from") +
        " " +
        tr(c) +
        '</h2><section class="sf-grid">' +
        grid.map(tile).join("") +
        "</section>"
      : "") +
    (more.length
      ? '<h2 class="sf-h">' +
        tr("Latest news") +
        " · " +
        visible.length +
        '</h2><section class="sf-lines">' +
        more.slice(0, 80).map(line).join("") +
        "</section>"
      : "")
  );
}
function decode(v) {
  try {
    return decodeURIComponent(v);
  } catch {
    return v;
  }
}
const prefix = () => "https://thekyivfrontline.com";
function canonical(s) {
  const path = s
    ? "/article/" + s.id
    : location.pathname.replace(/\/$/, "") || "/";
  return prefix() + path + (lang === "en" ? "" : "?lang=" + lang);
}
function shareLink(s) {
  if (s?.id) return prefix() + "/article/" + s.id + "?lang=" + lang;
  const raw = s?.url || "/";
  if (/^https?:\/\//.test(raw)) return raw;
  return prefix() + (raw.startsWith("/") ? raw : "/" + raw);
}
const shareIcons = {
  telegram:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21.8 4.2 2.9 11.4c-.8.3-.8.8-.1 1l4.6 1.4 1.8 5.6c.2.6.6.7 1 .4l2.6-2.1 4.8 3.5c.6.4 1.1.2 1.2-.6l2.8-14.2c.2-1-.4-1.5-1.2-1.2z"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.6 10.4 21.9 2h-1.7l-6.4 7.1L8.6 2H2.2l7.7 10.7L2.2 22h1.7l6.8-7.6 5.4 7.6h6.4z"/></svg>',
  whatsapp:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.1A8.9 8.9 0 0 0 4.4 16.7L3 21l4.4-1.4A8.9 8.9 0 1 0 12 3.1zm0 16.2c-1.4 0-2.8-.4-4-1.1l-.3-.2-2.6.8.8-2.5-.2-.3A7.3 7.3 0 1 1 12 19.3zm4-5.5c-.2-.1-1.3-.6-1.5-.7s-.4-.1-.5.1-.6.7-.8.9-.3.2-.5.1a6 6 0 0 1-1.8-1.1 6.6 6.6 0 0 1-1.2-1.5c-.1-.2 0-.4.1-.5l.4-.4.1-.3c0-.1 0-.3-.1-.4s-.5-1.3-.7-1.7-.4-.4-.5-.4h-.5c-.2 0-.4.1-.6.3s-.8.8-.8 1.9.8 2.2.9 2.3a8.7 8.7 0 0 0 3.3 2.8c1.2.5 1.7.6 2.3.5s1.3-.5 1.5-1 .2-.9.1-1z"/></svg>',
  viber:
    '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.1 2.2c-4.7 0-8.6 3.3-8.6 8.1 0 2.5 1.1 4.7 2.9 6.3v3.2l3-1.6c.8.2 1.7.3 2.7.3 4.7 0 8.6-3.3 8.6-8.1s-3.9-8.2-8.6-8.2zm4.6 11.3c-.2.5-.9 1-1.4 1.1-.4.1-.8.2-2.6-.5-2.2-.9-3.6-3.2-3.7-3.4s-1-1.3-1-2.5.6-1.8.9-2c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .5.4l.8 1.9c.1.2 0 .4-.1.6l-.3.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.8-1c.2-.2.4-.2.6-.1l1.8.8c.2.1.4.2.4.4 0 .3 0 .8-.3 1.1z"/></svg>',
  link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1"/><path d="M14 11a5 5 0 0 0-7.1 0l-2 2A5 5 0 0 0 12 20.1l1.1-1.1"/></svg>',
};
function shareBar(s, article = false) {
  if (!s) return "";
  const title = s.rawTitle || s.title || "";
  const page = shareLink(s);
  const u = encodeURIComponent(page),
    t = encodeURIComponent(title),
    both = encodeURIComponent(title + " " + page);
  const item = (href, label, icon, extra = "") =>
    '<a class="share-btn" href="' +
    href +
    '" aria-label="' +
    esc(label) +
    '" title="' +
    esc(label) +
    '"' +
    extra +
    ">" +
    shareIcons[icon] +
    "</a>";
  return (
    '<div class="sharebar' +
    (article ? " sharebar-article" : "") +
    '" role="group" aria-label="' +
    esc(tr("Share")) +
    '">' +
    item(
      "https://t.me/share/url?url=" + u + "&text=" + t,
      "Telegram",
      "telegram",
      ' target="_blank" rel="noopener noreferrer"',
    ) +
    item(
      "https://twitter.com/intent/tweet?url=" + u + "&text=" + t,
      "X",
      "x",
      ' target="_blank" rel="noopener noreferrer"',
    ) +
    item(
      "https://wa.me/?text=" + both,
      "WhatsApp",
      "whatsapp",
      ' target="_blank" rel="noopener noreferrer"',
    ) +
    item("viber://forward?text=" + both, "Viber", "viber") +
    '<button type="button" class="share-btn' +
    (article ? '" id="share"' : '"') +
    ' data-share-copy="' +
    esc(page) +
    '" aria-label="' +
    esc(tr("Copy link")) +
    '" title="' +
    esc(tr("Copy link")) +
    '">' +
    shareIcons.link +
    "</button></div>"
  );
}
function shares(s) {
  return shareBar(s, true);
}
function controls(s) {
  const b = el("save"),
    has = () => saved.some((x) => x.id === s.id);
  function sync() {
    b.textContent = tr(has() ? "Remove from saved" : "Save story");
    b.setAttribute("aria-pressed", has());
  }
  sync();
  b.onclick = () => {
    const old = saved;
    saved = has()
      ? saved.filter((x) => x.id !== s.id)
      : [snapshot(s), ...saved];
    if (!persist()) {
      saved = old;
      b.textContent = tr("Storage unavailable");
    } else sync();
  };
  el("size").onclick = (e) => {
    e.target.setAttribute(
      "aria-pressed",
      main.querySelector(".copy").classList.toggle("large"),
    );
    progress();
  };
}
function savedPage() {
  if (!saved.length)
    return (
      "<p>" +
      tr("Select “Save story” on an article to read it later on this device.") +
      '</p><a class="region" href="#latest">' +
      tr("Latest news") +
      " →</a>"
    );
  return (
    '<button id="clear">' +
    tr("Clear all") +
    "</button>" +
    saved
      .map((x) =>
        lookup.has(x.id)
          ? rows([lookup.get(x.id)])
          : '<div class="news"><time>' +
            day(x.publishedAt) +
            "</time><span>" +
            esc(x.title) +
            "<small>" +
            esc(x.desk) +
            "</small></span></div>",
      )
      .join("")
  );
}
function paras(lines) {
  return lines.map((p) => "<p>" + tr(p) + "</p>").join("");
}
function mapGroup(title, items, columns) {
  return (
    '<h2 class="section">' +
    tr(title) +
    '</h2><ul class="maplist' +
    (columns ? " columns" : "") +
    '">' +
    items
      .map(
        ([href, label]) =>
          '<li><a href="' + href + '">' + esc(tr(label)) + "</a></li>",
      )
      .join("") +
    "</ul>"
  );
}
function infoPage(id) {
  if (id === "editorial-standards")
    return paras([
      "We distinguish factual reporting from analysis and label estimates.",
      "Each summary links to its source. Stock photos are illustrative.",
      "Loss totals on the homepage are Ukrainian General Staff estimates. They are labeled as unverified.",
      "The live radar, power schedules, and currency and fuel figures are monitoring views. During an alert, follow local sirens and official instructions.",
    ]);
  if (id === "corrections")
    return (
      paras([
        "Send the article link and supporting evidence to the editorial team. We review reports and mark substantive changes with an update time.",
        "A correction keeps the original address and publication time. When a story changes, the article shows an update time in Kyiv time.",
      ]) + '<p><a class="region" href="/contact">' + tr("Contact") + "</a></p>"
    );
  if (id === "contact") {
    const email = payload.config.email;
    return (
      paras([
        "Send a tip, a correction, or a press question to the newsroom.",
      ]) +
      "<p><strong>" +
      tr("Editorial contact") +
      "</strong><br>" +
      esc(email || tr("Not supplied")) +
      '</p><p><a class="region" href="https://t.me/thekyivfrontline" target="_blank" rel="noopener noreferrer">Telegram · @thekyivfrontline ↗</a></p>' +
      paras([
        "Use Telegram for news tips. Do not send sensitive personal documents through an open channel.",
      ])
    );
  }
  if (id === "privacy") {
    const section = (title, lines) => "<h2>" + tr(title) + "</h2>" + paras(lines);
    const policies = [
      ["Google", "https://policies.google.com/technologies/partner-sites"],
      ["Cloudflare", "https://www.cloudflare.com/privacypolicy/"],
      ["Expo", "https://expo.dev/privacy"],
      ["Apple", "https://www.apple.com/legal/privacy/"],
    ]
      .map(([name, url]) => '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + name + "</a>")
      .join(", ");
    const email = esc(payload.config.email);
    return (
      paras([
        "Last updated: 23 December 2026",
        "This policy covers this website and The Kyiv Frontline mobile app. Neither needs an account.",
      ]) +
      section("The mobile app", [
        "Your followed places, outage groups, language and saved stories are kept on your phone, with a copy of the latest news and schedules. Deleting the app removes them from the phone. Your phone's own backup may keep a copy.",
        "The app does not ask for your location. You choose the places yourself.",
        "If you turn on outage notifications, our server stores a notification token that identifies the app on your phone, your app language, and the name, region, outage group and notification choices of each place you turned them on for. It does not store your name, email address or phone number. We use this data only to send the notifications you asked for.",
        "Notifications are delivered through Expo and then Apple or Google. They receive the token and the text of the notification.",
        "To delete this data from our server, turn off all reminders and change alerts inside the app while you are online. Turning notifications off only in your phone's settings does not delete it. If you delete the app, we remove the data once the delivery service tells us the app is gone. Database backups can keep deleted data for up to 30 days.",
        "The app loads earthquake and disaster reports directly from USGS and GDACS. For places in the United States it also asks the US National Weather Service for warnings, using the coordinates of the city you follow, not your position. These services see your IP address.",
        "The app has no ads and no analytics. We do not sell app data or share it for advertising.",
      ]) +
      section("This website", [
        "Search runs in your browser. Saved stories, your language, radar settings and outage group also stay in your browser. Clearing the site's data removes them.",
        "We count visits with Cloudflare Web Analytics, which does not use cookies. Google Analytics loads and sets its cookies only if you accept it. You can change your choice at the bottom of any page.",
        "Pages also load Google's advertising script (AdSense). Google receives your IP address and browser details and may use cookies to show and measure ads, including ads based on your visits to this and other sites. This does not depend on your analytics choice.",
        "Some pages load maps and live figures directly from OpenFreeMap, Esri, DeepState, the National Bank of Ukraine and Monobank. These services see your IP address.",
      ]) +
      section("Servers and other companies", [
        "Cloudflare runs the website and the app's servers. It processes your IP address to deliver pages and stop abuse. Server logs can include your IP address and approximate location and are kept for up to 7 days.",
        "The companies named here may process data outside your country, including in the United States. Links to original reports open other websites with their own policies.",
      ]) +
      "<p>" + tr("Their privacy policies") + ": " + policies + "</p>" +
      section("Your rights", [
        "We send notifications and use Google Analytics with your consent, which you can withdraw at any time as described above. We keep server logs and count visits because we have a legitimate interest in running a safe and useful service.",
        "Depending on where you live, you may have the right to see, correct or delete your data, to object to its use, and to complain to your data protection authority. Write to us to use these rights. We do not know which app entry is yours, so the quickest way to delete it is in the app.",
        "We will update this page and its date when something changes.",
      ]) +
      '<p><a href="mailto:' + email + '">' + email + "</a></p>"
    );
  }
  if (id === "terms")
    return paras([
      "This site publishes independent reporting and live regional monitoring. It is not an official civil-defense warning service.",
      "During air alerts, follow local sirens and the instructions of Ukrainian authorities. Radar reports are approximate.",
      "Homepage loss totals are estimates from Ukraine’s General Staff and have not been independently verified by this newsroom.",
      "You may share links to our articles. Summaries are not a substitute for the original report linked on each story.",
      "We correct factual errors we can confirm and show the update time on the article.",
    ]);
  const regions = Object.keys(uaRegions).map((key) => [
    "/ukraine/" + key,
    uaRegions[key][lang === "uk" ? 1 : 0],
  ]);
  return (
    mapGroup("News", [
      ["/", "Home"],
      ["/latest", "Latest news"],
      ["/search", "Search"],
      ["/saved", "Saved stories"],
      ...sections.slice(1).map((name) => ["/section/" + slug(name), name]),
    ]) +
    mapGroup("Live Ukraine", [
      ["/radar", "Live Radar"],
      ["/ukraine?view=power", "Power outage schedules"],
      ["/ukraine?view=economy", "Economy · FX & fuel"],
      ["/ukraine?view=pulse", "Regional pulse"],
      ["/ukraine", "All regions"],
    ]) +
    mapGroup("Ukraine Regions", regions, true) +
    mapGroup("About Kyiv Frontline", [
      ["/about", "About this edition"],
      ["/editorial-standards", "Editorial standards"],
      ["/corrections", "Corrections"],
      ["/contact", "Contact"],
      ["/privacy", "Privacy policy"],
      ["/terms", "Terms of use"],
      ["/rss.xml", "RSS"],
    ])
  );
}
function imprint() {
  const c = payload.config;
  const handle =
    String(c.telegram || "").replace(/\/+$/, "").split("/").pop() ||
    "thekyivfrontline";
  return (
    '<h2 class="section">' +
    tr("Masthead") +
    "</h2>" +
    Object.entries({
      "Publisher / legal entity": c.publisher,
      "Editor-in-chief / team": c.editor,
      "Registered city": c.city,
      "Editorial contact": c.email,
    })
      .map(
        ([k, v]) =>
          "<p><strong>" +
          tr(k) +
          "</strong><br>" +
          esc(v || tr("Not supplied")) +
          "</p>",
      )
      .join("") +
    '<a class="region" href="' +
    safe(c.telegram) +
    '">Telegram · @' +
    esc(handle) +
    " ↗</a>" +
    [
      [
        "Editorial standards",
        "We distinguish factual reporting from analysis and label estimates.",
      ],
      [
        "Sourcing",
        "Each summary links to its source. Stock photos are illustrative.",
      ],
      [
        "Corrections",
        "Send the article link and supporting evidence to the editorial team. We review reports and mark substantive changes with an update time.",
      ],
    ]
      .map(
        ([h, p]) =>
          '<h2 class="section">' + tr(h) + "</h2><p>" + tr(p) + "</p>",
      )
      .join("")
  );
}
function normalize(s) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replaceAll("ı", "i")
    .replace(/киів|киев|kiyiv|kyiv|kyyiv|kiev|киив/g, "kyiv")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}
function searchPage() {
  return (
    '<input type="search" id="query" aria-label="Search articles" placeholder="Search by topic or keyword"><div class="filters" id="desks">' +
    ["All", ...sections.slice(1)]
      .map((x) => '<button data-section="' + x + '">' + tr(x) + "</button>")
      .join("") +
    '</div><div class="actions"><label>' +
    tr("Date") +
    ' <input id="date" type="date"></label><label>' +
    tr("Sort") +
    ' <select id="sort"><option value="relevance">' +
    tr("Relevance") +
    '</option><option value="newest">' +
    tr("Newest") +
    '</option></select></label></div><div id="results" aria-live="polite"></div>'
  );
}
function search(params) {
  const field = el("query");
  field.value = params.get("q") || "";
  el("date").value = params.get("date") || "";
  let chosen = sections.includes(params.get("desk"))
    ? params.get("desk")
    : "All";
  if (params.get("sort") === "newest") el("sort").value = "newest";
  const index = latest.map((s) => [
    s,
    ...Object.values(s.translations).map((t) => [
      normalize(t.title),
      normalize(
        [s.desk, tr(s.desk), s.topic, t.topic, t.deck, ...t.body].join(" "),
      ),
    ]),
  ]);
  function results() {
    const terms = normalize(field.value).split(" ").filter(Boolean);
    const filtered = [];
    for (const [s, ...fields] of index) {
      if (
        (chosen !== "All" &&
          s.desk !== chosen &&
          !(chosen === "War in Ukraine" && s.war)) ||
        (el("date").value && dateKey(s.publishedAt) !== el("date").value)
      )
        continue;
      const hits = terms.map((term) =>
        Math.max(
          ...fields.map(([title, text]) =>
            title.includes(term) ? 4 : text.includes(term) ? 1 : 0,
          ),
        ),
      );
      if (hits.every(Boolean))
        filtered.push([s, hits.reduce((a, b) => a + b, 0)]);
    }
    if (el("sort").value === "relevance") filtered.sort((a, b) => b[1] - a[1]);
    el("results").innerHTML =
      rows(filtered.map((x) => x[0])) ||
      "<p>" + tr("No matching stories. Try a shorter search.") + "</p>";
    for (const b of el("desks").children)
      b.setAttribute("aria-pressed", b.dataset.section === chosen);
    const q = new URLSearchParams(location.search);
    for (const [k, v] of Object.entries({
      q: field.value,
      desk: chosen === "All" ? "" : chosen,
      date: el("date").value,
      sort: el("sort").value === "newest" ? "newest" : "",
    }))
      if (v) q.set(k, v);
      else q.delete(k);
    if (location.protocol !== "file:")
      history.replaceState(
        null,
        "",
        location.pathname + (q.size ? "?" + q : ""),
      );
  }
  field.oninput = () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(results, 150);
  };
  el("date").onchange = el("sort").onchange = results;
  el("desks").onclick = (e) => {
    if (e.target.dataset.section) {
      chosen = e.target.dataset.section;
      results();
    }
  };
  results();
}
function metadata(title, s) {
  const name = "The Kyiv Frontline",
    u = canonical(s),
    headline = s?.rawTitle || tr(title) || name;
  document.title = (title ? headline + " | " : "") + name;
  const image = new URL(
    s?.image || latest.find((x) => x.position === "lead").image,
    prefix() + "/",
  ).href;
  const description =
    s?.original.deck || name + " · " + tr("Latest news") + " · " + day(edition);
  for (const n of document.querySelectorAll("[data-seo], script[type='application/ld+json']")) n.remove();
  const add = (tag, attrs, text = "") => {
    const node = document.createElement(tag);
    node.dataset.seo = "";
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    node.textContent = text;
    document.head.append(node);
  };
  add("link", { rel: "canonical", href: u });
  const tags = {
    description,
    "og:type": s ? "article" : "website",
    "og:site_name": name,
    "og:title": headline,
    "og:description": description,
    "og:url": u,
    "og:image": image,
    "twitter:card": "summary_large_image",
    "twitter:title": headline,
    "twitter:description": description,
    "twitter:image": image,
  };
  if (s)
    Object.assign(tags, {
      "article:published_time": s.publishedAt,
      "article:section": tr(s.desk),
    });
  for (const [key, content] of Object.entries(tags))
    add("meta", {
      [key.startsWith("og:") || key.startsWith("article:")
        ? "property"
        : "name"]: key,
      content,
    });
  const publisher = {
    "@type": "NewsMediaOrganization",
    name,
    url: prefix(),
    logo: { "@type": "ImageObject", url: prefix() + "/media/brand-mark.svg" },
  };
  if (s || !route || route === "about")
    add(
      "script",
      { type: "application/ld+json" },
      JSON.stringify({
        "@context": "https://schema.org",
        ...(s
          ? {
              "@type": "NewsArticle",
              headline,
              description,
              datePublished: s.publishedAt,
              dateModified: s.updatedAt || s.publishedAt,
              inLanguage: s.fallback ? "en" : lang, articleBody:s.original.body.join(" ").replaceAll("##",""),author:{ "@type":"Organization",name,url:prefix()+"/" },
              image: [image],
              publisher,
              mainEntityOfPage: u,
            }
          : publisher),
      }).replaceAll("<", "\\u003c"),
    );
}
function pathFor(hash) {
  const [r, v = "", topic = ""] = hash.slice(1).split("/").map(decode);
  const path =
    r === "article"
      ? "/article/" + (lookup.get(v)?.id || encodeURIComponent(v))
      : r === "section"
        ? "/section/" + encodeURIComponent(slug(v))
        : r === "q"
          ? "/search"
          : r
            ? "/" + encodeURIComponent(r)
            : "/";
  const params = new URLSearchParams();
  if (r === "q") params.set("q", v);
  if (topic && r === "section") params.set("topic", topic);
  if (lang !== "en") params.set("lang", lang);
  return path + (params.size ? "?" + params : "");
}
function render(reset = true) {
  disposeMap?.();disposeMap=null;wireObserver?.disconnect();main.classList.remove("sponsored");
  clearTimeout(searchTimer);
  lang = initialLanguage();
  document.documentElement.lang = lang;
  preference("language", lang);
  prepare();
  const file = location.protocol === "file:";
  if (location.hash && !file)
    history.replaceState(null, "", pathFor(location.hash));
  const current = file
    ? new URL(pathFor(location.hash), prefix())
    : new URL(location.href);
  const [r, v] = current.pathname.slice(1).split("/").map(decode);
  route = r==='radar.html'?'radar':r==='power'?'ukraine':r;
 document.body.classList.toggle('radar-page',route==='radar');
  const params = current.searchParams;
  const story = r === "article" ? lookup.get(v) : null;
  const c = r === "section" ? sections.find((x) => slug(x) === v) : null;
  for (const [node, html] of templates) node.innerHTML = html;
  el("lang").value = lang;
  const langCode = document.querySelector(".lang-code");
  if (langCode) langCode.textContent = lang.toUpperCase();
  el("lang").onchange = (e) => {
    const value = e.target.value;
    preference("language", value);
    if (!file) {
      const u = new URL(location.href);
      u.searchParams.set("lang", value);
      history.replaceState(null, "", u);
    }
    render(false);
    el("lang").focus({ preventScroll: true });
  };
  populateMenu();
  let html,
    title = "";
  if((route==='ukraine'||r==='power')&&(!v||r==='power'||Object.hasOwn(uaRegions,v))){
    title=v&&r!=='power'?hub.name(v)+' · '+hub.label():hub.label()
    html='<div class="hub" id="hubPage"></div>'
  }else if (!r) html = home();
 else if(route==='radar'){title='Live Radar';html=radarShell(true)}
  else if (story) {
    title = story.rawTitle;
    html = article(story);
  } else if (r === "section" && c) {
    title = c;
    html = archive(c, params.get("topic") || "");
  } else if (r === "latest") {
    title = "Latest news";
    html = latestPage();
  } else if (r === "saved") {
    title = "Saved stories";
    html = savedPage();
  } else if (r === "search" || r === "archive") {
    title = r === "archive" ? "Archive" : "Search";
    html = searchPage();
  } else if (r === "about") {
    title = "About this edition";
    html = imprint();
  } else if (infoRoutes[r]) {
    title = infoRoutes[r];
    html = infoPage(r);
  } else {
    title = "Page unavailable";
    html = '<a href="#latest">Latest news</a>';
  }
  document.querySelector("nav div").innerHTML = links(
    story ? story.desk : !r ? "Home" : c,
  );
  const lossWrap = document.querySelector(".loss-wrap");
  const hideLoss = !!r && c !== "War in Ukraine";
  if (document.querySelector(".loss")) document.querySelector(".loss").hidden = hideLoss;
  if (lossWrap) lossWrap.hidden = hideLoss;
  document.querySelector(".topics").hidden = !!r;
  document.querySelector(".topics time").textContent = new Intl.DateTimeFormat(
    lang === "en" ? "en-US" : lang,
    { dateStyle: "full", timeZone: "Europe/Kyiv" },
  ).format(new Date(edition));
  const editionNote = document.querySelector(".edition>p");
  if (editionNote)
    editionNote.textContent =
      day(edition) +
      " · " +
      tr("References and photo credits appear at the end of each article.");
  const estimateNote = document.querySelector(".edition details:last-child p");
  if (estimateNote)
    estimateNote.textContent = tr(
      "These estimates have not been independently verified.",
    );
  if(document.querySelector(".loss")&&typeof losses==="function")losses(payload.losses);
  const lcp = main.querySelector('img[fetchpriority="high"]');
  main.innerHTML = r && route!=="radar"
    ? '<div class="page">' +
      (story ? "" : "<h1>" + tr(title) + "</h1>") +
      html +
      "</div>"
    : html;
  const nextLcp = main.querySelector('img[fetchpriority="high"]');
  if (
    lcp &&
    nextLcp &&
    lcp.getAttribute("src") === nextLcp.getAttribute("src")
  )
    nextLcp.replaceWith(lcp);
  hub.mount(r==='power'?'':v);if(story)bindPhoto();
  enhance(story);
  if (story) controls(story);
  if (el("clear"))
    el("clear").onclick = () => {
      const old = saved;
      saved = [];
      if (!persist()) saved = old;
      render();
    };
  if (r === "search") search(params);
  localize();
  metadata(title, story);
  document.querySelector('footer a[href*="rss"]').href =
    lang === "en" ? "/rss.xml" : "/rss-" + lang + ".xml";
  if (!file)
    for (const a of document.querySelectorAll('a[href^="#"]'))
      a.setAttribute("href", pathFor(a.getAttribute("href")));
  for (const a of document.querySelectorAll("footer a[data-region]")) {
    const names = uaRegions[a.dataset.region];
    if (names) a.textContent = names[lang === "uk" ? 1 : 0];
  }
  if (reset) {
    if (r) (el("query") || main).focus({ preventScroll: true });
    scrollTo(0, 0);
  }
  el("progress").hidden = !story;
  progress();
  bindWireFilters();
  mountMiniHeader();
}
function bindWireFilters() {
  const nav = document.querySelector(".wire-filters");
  if (!nav) return;
  nav.onclick = (e) => {
    const btn = e.target.closest("[data-desk]");
    if (!btn) return;
    const desk = btn.getAttribute("data-desk");
    nav.querySelectorAll("[data-desk]").forEach((node) =>
      node.setAttribute("aria-pressed", String(node === btn)),
    );
    const list =
      desk === "All"
        ? latest
        : latest.filter(
            (s) =>
              s.desk === desk ||
              (desk === "War in Ukraine" && s.war) ||
              (desk === "Sport" && (s.topicKey === "Sport" || s.desk === "Sport")),
          );
    const host = document.getElementById("wireList");
    if (host) host.innerHTML = rows(list);
  };
}
function mountMiniHeader() {
  let bar = document.getElementById("minihead");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "minihead";
    bar.hidden = true;
    document.body.append(bar);
  }
  bar.innerHTML =
    '<div class="minihead-inner"><a href="/">' +
    esc(tr("The Kyiv Frontline")) +
    '</a><div class="mini-desks"><a href="/section/war-in-ukraine">' +
    esc(tr("War")) +
    '</a><a href="/section/diplomacy">' +
    esc(tr("Diplomacy")) +
    '</a><a href="/section/economy">' +
    esc(tr("Economy")) +
    '</a><a href="/radar">' +
    esc(tr("Live Radar")) +
    '</a></div><label class="globe mini-globe"><span class="lang-code">' +
    lang.toUpperCase() +
    '</span><select aria-label="' +
    esc(tr("Language")) +
    '"><option value="en">English</option><option value="tr">Türkçe</option><option value="uk">Українська</option></select></label></div>';
  const select = bar.querySelector("select");
  select.value = lang;
  select.onchange = () => {
    preference("language", select.value);
    const u = new URL(location.href);
    u.searchParams.set("lang", select.value);
    history.replaceState(null, "", u);
    render(false);
  };
  const sync = () => {
    bar.hidden = window.scrollY < 220 || document.body.classList.contains("radar-page");
  };
  if (!window.__tkfMiniHead) {
    window.__tkfMiniHead = true;
    addEventListener("scroll", () => {
      const node = document.getElementById("minihead");
      if (node)
        node.hidden =
          window.scrollY < 220 || document.body.classList.contains("radar-page");
    }, { passive: true });
  }
  sync();
}
function progress() {
  requestAnimationFrame(() => {
    const body = document.querySelector("article");
    if (!body) return;
    const end = body.getBoundingClientRect().bottom + scrollY - innerHeight;
    el("progress").firstElementChild.style.transform =
      "scaleX(" + (end <= 0 ? 1 : Math.min(1, scrollY / end)) + ")";
  });
}
addEventListener("scroll", progress, { passive: true });
addEventListener("resize", progress);
function go(path) {
  if (location.protocol === "file:") {
    location.hash = path.replace(/^\//, "");
    return;
  }
  history.pushState(null, "", path);
  render();
}
document.addEventListener("submit", (e) => {
  const form = e.target;
  if (!form?.classList?.contains("directory-search")) return;
  e.preventDefault();
  const value = String(new FormData(form).get("q") || "").trim();
  if (location.protocol === "file:") {
    location.hash = value ? "q/" + encodeURIComponent(value) : "search";
    return;
  }
  const params = new URLSearchParams();
  if (value) params.set("q", value);
  if (lang !== "en") params.set("lang", lang);
  go("/search" + (params.size ? "?" + params : ""));
});
document.addEventListener("click", async (e) => {
  const copy = e.target.closest("[data-share-copy]");
  if (copy) {
    e.preventDefault();
    e.stopPropagation();
    const value = copy.getAttribute("data-share-copy");
    try {
      await navigator.clipboard.writeText(value);
      copy.setAttribute("aria-label", tr("Link copied"));
      copy.classList.add("copied");
      let note = copy.parentElement.querySelector(".share-copied");
      if (!note) {
        note = document.createElement("span");
        note.className = "share-copied";
        copy.parentElement.append(note);
      }
      note.textContent = tr("Copied");
      setTimeout(() => {
        copy.setAttribute("aria-label", tr("Copy link"));
        copy.classList.remove("copied");
        note.remove();
      }, 1400);
    } catch {
      prompt(tr("Copy link"), value);
    }
    return;
  }
  const a = e.target.closest("a");
  if (
    !a ||
    a.target ||
    a.origin !== location.origin ||
    e.ctrlKey ||
    e.metaKey ||
    e.shiftKey ||
    e.altKey ||
    e.button ||
    location.protocol === "file:" ||
    !/^\/(?:ukraine(?:\/|$)|power\/?$|article\/|section\/|(?:latest|search|archive|saved|about|radar|editorial-standards|corrections|contact|privacy|terms|sitemap)?$)/.test(
      a.pathname,
    )
  )
    return;
  e.preventDefault();
  go(a.href);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (menu.open) menu.close();
    else el("query")?.blur();
    return;
  }
  if (
    e.key === "/" &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !menu.open &&
    !e.target.closest("input,textarea,select,[contenteditable]")
  ) {
    e.preventDefault();
    if (el("query")) el("query").focus();
    else go("/search");
  }
});
async function start() {
  const offline = location.protocol === "file:";
  const hero = document.querySelector('.feature img[fetchpriority="high"]');
  if (hero) {
    try {
      await hero.decode();
    } catch {}
  }
  const [stories, losses, config] = await Promise.all(
    ["stories", "losses", "site-config"].map(async (key) => {
      if (!offline)
        try {
          const res = await fetch("/data/" + key + ".json", {
            cache: "no-store",
            signal: AbortSignal.timeout(12000),
          });
          if (res.ok) {
            const data = await res.json();
            if (
              key === "stories"
                ? Array.isArray(data) && data.length
                : key === "losses"
                  ? data?.totals
                  : data?.siteUrl
            )
              return data;
          }
        } catch {}
      if (typeof fallback === "undefined") {
        window.backup ||= new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "stories.js";
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
        await window.backup;
      }
      return fallback[key === "site-config" ? "config" : key];
    }),
  );
  const brief = location.pathname.match(/^\/article\/(brief-\d+-\d+)/);
  if (brief) {
    try {
      const r = await fetch("/data/story.json?id=" + brief[1], {
        signal: AbortSignal.timeout(8000),
      });
      if (r.ok) {
        const full = await r.json();
        if (full?.id) {
          const i = stories.findIndex((s) => s.id === full.id);
          if (i >= 0) stories[i] = full;
          else stories.unshift(full);
        }
      }
    } catch {}
  }
 payload = { stories, losses, config };
  prepare();
  loadSaved();
  render();
  window.onhashchange = window.onpopstate = () => render();
  document.documentElement.dataset.ready = "true";
  refreshLiveStories();
}
async function refreshLiveStories() {
  if (location.protocol === "file:" || window.prebuilding) return;
  for (let attempt = 0; attempt < 4; attempt++) {
    if (attempt) await new Promise((resolve) => setTimeout(resolve, 4000 * attempt));
    try {
      const res = await fetch("/data/stories.json", {
        cache: "no-store",
        signal: AbortSignal.timeout(12000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      if (!Array.isArray(data) || !data.length) continue;
      const newest = Math.max(
        ...data.map((s) => Date.parse(s.publishedAt) || 0),
      );
      const current = Math.max(
        ...(payload.stories || []).map((s) => Date.parse(s.publishedAt) || 0),
      );
      if (data.length !== payload.stories.length || newest > current) {
        payload.stories = data;
        prepare();
        render(false);
      }
      return;
    } catch {}
  }
}

// Photo credit that the licence asks for: author, licence (linked), source, and that we cropped/resized it.
function licenceUrl(l) {
  const m = /^CC BY(-SA)? (\d\.\d)(?: ([a-z]{2}))?$/i.exec(String(l || "").trim());
  if (m) return "https://creativecommons.org/licenses/by" + (m[1] ? "-sa" : "") + "/" + m[2] + "/" + (m[3] ? m[3].toLowerCase() + "/" : "");
  if (/^CC0/i.test(l || "")) return "https://creativecommons.org/publicdomain/zero/1.0/";
  return "";
}
function photoCaption(s) {
  if (!hasPhoto(s)) return "";
  const pc = s.photoCredit || {}, ic = s.imageCredit || {};
  const link = String(pc.url || ic.url || "");
  if (!/^https:\/\//.test(link)) return "";
  let who = String(pc.name || ic.name || "").replace(/^Photo:\s*/i, "");
  let where = "", lic = String(pc.license || "");
  if (pc.kind === "wikimedia-commons" || /commons\.wikimedia\.org/.test(link)) {
    where = "Wikimedia Commons";
    who = who.replace(/\s*\/\s*Wikimedia Commons\s*$/i, "");
    if (lic && who.endsWith(" / " + lic)) who = who.slice(0, -(" / " + lic).length);
  } else if (/unsplash\.com/.test(link)) {
    where = "Unsplash"; lic = lic || "Unsplash License";
  } else return "";
  const lu = /unsplash/i.test(where) ? "https://unsplash.com/license" : licenceUrl(lic);
  return '<p class="credit photo-note" style="font:13px/1.45 Inter,Arial,sans-serif;color:#545658;margin:4px auto 18px;max-width:740px">' +
    esc(tr("Photo")) + ': <a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">' + esc(who || where) + '</a>' +
    (lic ? ' / ' + (lu ? '<a href="' + lu + '" target="_blank" rel="license noopener noreferrer">' + esc(lic) + '</a>' : esc(lic)) : '') +
    ' / ' + where + (where === "Wikimedia Commons" ? ' · ' + esc(tr("cropped and resized")) : '') + '</p>';
}
function references(s){ const e=esc;
 const groups=new Map();
 for(const x of s.refs||[s.source]){if(!/^https:\/\//.test(x.url))continue;if(!groups.has(x.name))groups.set(x.name,[]);groups.get(x.name).push(x)}
 const links=s.contextLinks?.length?'<aside style="padding:14px 0;margin-top:1.4em;border-top:2px solid #0d776d"><b>Related coverage</b>'+s.contextLinks.map(x=>'<a style="display:block;line-height:1.45;margin-top:10px;color:#06685f;text-decoration:underline" href="/article/'+e(x.id)+'">'+e(x.title)+' ↗</a>').join('')+'</aside>':'';
 const sourceUrl=e(s.originalURL||s.source?.url||'');
 const photoCredit=photoCaption(s);
 const credits='<p class="byline">'+tr("Reported by")+' <a href="'+sourceUrl+'" target="_blank" rel="noopener noreferrer">'+(s.publisher||e(s.source?.name||''))+'</a> · '+day(s.publishedAt)+'</p>'+photoCredit;
 const photoNote='';
 return links+'<details class="tkfrefs"><summary>'+esc(tr("References"))+'</summary>'+credits+Array.from(groups,([name,rows])=>'<p><b>'+e(name)+'</b> '+(rows[0].tg?'<a target="_blank" rel="noopener" href="https://t.me/'+e(rows[0].tg)+'">Telegram ↗</a>':'')+'<br>'+rows.map((x,i)=>'<a style="text-decoration:underline;margin-right:12px" target="_blank" rel="noopener noreferrer" href="'+e(x.url)+'">'+(i+1)+' · '+e(x.label||'Original report')+' ↗</a>').join(' ')+'</p>').join('')+photoNote+'</details>'
}
function photoDialog(img){
 const modal=document.createElement('dialog'),full=document.createElement('img'),bar=document.createElement('div'),close=document.createElement('button');
 modal.setAttribute('aria-label',img.alt||'Photo');modal.className='tkf-viewer';
 full.src=img.currentSrc||img.src;full.alt=img.alt;
 close.type='button';close.textContent='×';close.setAttribute('aria-label','Close image');
 bar.textContent=img.alt;modal.append(full,bar,close);document.body.append(modal);
 close.onclick=()=>modal.close();modal.onclick=ev=>{if(ev.target===modal)modal.close()};
 modal.onclose=()=>{modal.remove();img.focus({preventScroll:true})};modal.showModal()
}
const viewStyle=document.createElement('style');viewStyle.textContent=`
dialog.tkf-viewer[open]{position:fixed!important;inset:0!important;margin:auto!important;transform:none!important;background:#071321!important;padding:0!important;border:0!important;width:100vw!important;max-width:100vw!important;height:100dvh!important;max-height:100dvh!important;color:white!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:14px}
.tkf-viewer img{display:block;width:96vw!important;height:80dvh!important;object-fit:contain!important;cursor:default}.tkf-viewer div{font:14px/1.4 system-ui;max-width:82%;text-align:center}.tkf-viewer button{position:absolute;right:15px;top:15px;font:32px/1 system-ui;color:#fff;background:#162738;border:1px solid #fff6;border-radius:50%;width:48px;height:48px;cursor:pointer}
.lead .feature>div{margin:0 auto!important;width:100%!important;padding-top:18px}.lead .feature>img{display:block;max-width:100%}.page article .tkf-photo{display:block!important;width:100%!important;height:auto!important;max-height:80vh;object-fit:contain!important;cursor:zoom-in;margin:20px auto 8px}.page article .copy h2{font:700 clamp(22px,3vw,31px)/1.17 Georgia,serif;margin:1.45em 0 .55em;text-wrap:balance}.page article .copy p{line-height:1.72;max-width:72ch;margin:0 auto 1.1em}.page article .copy,.page article .tkfrefs{max-width:740px;margin-inline:auto}.tkfrefs a{color:#006c77}
`;document.head.append(viewStyle);
function chartFigure(s){
 if(!s.chartUrl)return '';
 return '<figure style="display:block;margin:24px 0;width:100%"><img class="tkf-photo" decoding="async" loading="lazy" width="960" height="540" style="width:100%;height:auto;object-fit:contain" src="'+s.chartUrl+'" alt="'+s.chartAlt.replaceAll('"','&quot;')+'"><figcaption style="font:14px/1.5 system-ui;margin:8px 0">Five most frequent topics across '+s.chart.n+' headlines. Each link counts once. Other topics are omitted.</figcaption></figure>'
}
function bindPhoto(){
 for(const img of main.querySelectorAll('article img')){img.classList.add('tkf-photo');img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','Enlarge '+img.alt);
 img.onclick=ev=>{ev.preventDefault();ev.stopPropagation();photoDialog(img)};
 img.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();img.click()}}
}}
start();