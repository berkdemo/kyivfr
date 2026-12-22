let disposeMap, wireObserver;
function advert(key) {
  const cfg = payload.config.ads,
    slot = cfg?.slots?.[key];
  if (!cfg?.enabled || !slot?.enabled) return "";
  const box = ["article_inline", "article_sidebar_sticky"].includes(key);
  let content = "";
  const s = slot.sponsor;
  if (s && safe(s.url) !== "#" && /^(https:\/\/|media\/)/.test(s.image)) {
    content =
      '<a rel="sponsored noopener" target="_blank" href="' +
      safe(s.url) +
      '"><img width="' +
      (box ? 300 : 728) +
      '" height="' +
      (box ? 250 : 90) +
      '" decoding="async" alt="' +
      esc(s.alt || tr("Advertisement")) +
      '" src="' +
      esc(s.image) +
      '"></a>';
  } else if (
    cfg.provider === "adsense" &&
    /^ca-pub-\d+$/.test(cfg.adsenseClient) &&
    /^\d+$/.test(slot.slotId)
  ) {
    content =
      '<ins class="adsbygoogle" style="display:block" data-ad-client="' +
      cfg.adsenseClient +
      '" data-ad-slot="' +
      slot.slotId +
      '" data-ad-format="auto" data-full-width-responsive="true"></ins>';
  }
  return content
    ? '<div class="ad ' +
        key +
        '"><small>' +
        tr("Advertisement") +
        "</small>" +
        content +
        "</div>"
    : "";
}
function mountAds() {
  if (window.prebuilding) return;
  const units = document.querySelectorAll(
    "ins.adsbygoogle:not([data-ad-status]):not([data-pending])",
  );
  if (!units.length) return;
  if (!document.querySelector("script[data-provider]")) {
    const script = document.createElement("script");
    script.dataset.provider = "adsense";
    script.async = true;
    script.crossOrigin = "anonymous";
    script.src =
      "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=" +
      payload.config.ads.adsenseClient;
    document.head.append(script);
  }
  for (const unit of units)
    if (unit.offsetWidth) {
      unit.dataset.pending = "true";
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    }
}
function newsroom() {
  const picks = pickImportant(3, 1);
  for (const s of picks) s.position = "editors";
  const pool = latest.filter(
    (x) => !PLACED.test(x.position),
  );
  function take(n, where) {
    const found = pool.filter(where);
    const list = [
      ...found.filter((s) => hasPhoto(s)),
      ...found.filter((s) => !hasPhoto(s)),
    ].slice(0, n);
    for (const s of list) pool.splice(pool.indexOf(s), 1);
    return list;
  }
  const defense = take(5, (s) =>
    ["War in Ukraine", "Defense"].includes(s.desk),
  );
  const energy = take(4, (s) => ["Energy", "Economy"].includes(s.desk));
  const focus = take(
    3,
    (s) =>
      ["Diplomacy", "Technology"].includes(s.desk) || s.kind === tr("Analysis"),
  );
  const cards = (list) => list.map((x) => card(x)).join("");
  const split = (c, title) => {
    const list = take(4, (x) => x.desk === c);
    return (
      "<section>" +
      bar(tr(title), url(c)) +
      card(list.shift()) +
      rows(list) +
      "</section>"
    );
  };
  const desks =
    '<div class="deskduo">' +
    split("Kyiv", "Kyiv") +
    split("Culture", "Culture & Society") +
    "</div>";
  const rest = pool.splice(0);
  return (
    radarShell() +
    bar(tr("Editors’ picks"), "#latest", "Latest news") +
    '<div class="trio">' +
    cards(picks) +
    "</div>" +
    advert("home_mid_1") +
    bar(
      tr("War in Ukraine & Defense"),
      url("Defense"),
      tr("View all Defense"),
    ) +
    '<div class="defdesk">' +
    spread(defense.shift()) +
    "<div>" +
    cards(defense) +
    "</div></div>" +
    bar(tr("Energy & Economy"), url("Economy")) +
    '<div class="quartet energy">' +
    cards(energy) +
    "</div>" +
    advert("home_mid_2") +
    '<section class="focusband"><div class="wrap">' +
    bar(tr("In focus & analysis"), url("Diplomacy")) +
    '<div class="trio">' +
    cards(focus) +
    "</div></div></section>" +
    desks +
    (rest.length
      ? bar(tr("Latest news"), "/latest") +
        '<div class="latest-wire">' +
        rows(rest.slice(0, 6)) +
        "</div>" +
        (rest.length > 6
          ? '<details class="wire-more"><summary><span class="wm-open">' +
            tr("Show more news") +
            '</span><span class="wm-close">' +
            tr("Show less") +
            '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9l7 7 7-7"/></svg></summary><div class="latest-wire">' +
            rows(rest.slice(6)) +
            "</div></details>"
          : "")
      : "")
  );
}
function enhance(s) {
  updateSections();
  if (s) {
    const paragraphs = main.querySelectorAll(".copy>p");
    if (paragraphs.length >= 5) {
      paragraphs[2].insertAdjacentHTML("afterend", advert("article_inline"));
      const side = advert("article_sidebar_sticky");
      if (side) {
        main.classList.add("sponsored");
        main.insertAdjacentHTML(
          "beforeend",
          '<div class="stick">' + side + "</div>",
        );
      }
    }
    main
      .querySelector("article")
      .insertAdjacentHTML("afterend", advert("article_bottom"));
  }
  if (window.prebuilding) return;
  mountAds();
  const root = main.querySelector(".radar");
  if (root) {
    // kyivfr-live-data serves an older radar-core.js, so the role is set here too.
    root.querySelector(".field-canvas")?.setAttribute("role", "region");
    const ensureMapLibre = () => {
      if (globalThis.maplibregl?.Map) return Promise.resolve(globalThis.maplibregl);
      if (typeof loadMapLibre === "function") return loadMapLibre();
      if (globalThis.__maplibreLoading) return globalThis.__maplibreLoading;
      const prefix = location.protocol === "file:" ? "" : "/";
      if (
        ![...document.querySelectorAll('link[rel="stylesheet"]')].some((link) =>
          (link.getAttribute("href") || "").includes("maplibre-gl.css"),
        )
      ) {
        const css = document.createElement("link");
        css.rel = "stylesheet";
        css.href = prefix + "vendor/maplibre-gl.css";
        document.head.append(css);
      }
      globalThis.__maplibreLoading = new Promise((resolve, reject) => {
        const finish = () =>
          globalThis.maplibregl?.Map
            ? resolve(globalThis.maplibregl)
            : reject(Error("maplibregl unavailable"));
        const fail = () => {
          globalThis.__maplibreLoading = null;
          reject(Error("maplibre-gl.js failed"));
        };
        const existing = document.querySelector(
          'script[src*="vendor/maplibre-gl.js"]',
        );
        if (existing) {
          if (globalThis.maplibregl?.Map) return finish();
          existing.addEventListener("load", finish, { once: true });
          existing.addEventListener("error", fail, { once: true });
          return;
        }
        const script = document.createElement("script");
        script.src = prefix + "vendor/maplibre-gl.js";
        script.async = true;
        script.onload = finish;
        script.onerror = fail;
        document.head.append(script);
      }).catch((error) => {
        globalThis.__maplibreLoading = null;
        throw error;
      });
      return globalThis.__maplibreLoading;
    };
    const start = () => {
      let dispose = () => {};
      let cancelled = false;
      ensureMapLibre()
        .then(() => {
          if (!cancelled)
            dispose = startRadar(root, payload.config.radarApiBase) || dispose;
        })
        .catch(() => {
          if (cancelled) return;
          const notices = root.querySelector(".mapnote");
          if (!notices) return;
          notices.hidden = false;
          notices.textContent = "Map unavailable";
        });
      return () => {
        cancelled = true;
        dispose();
      };
    };
    if (root.classList.contains("expanded") || !window.IntersectionObserver)
      disposeMap = start();
    else {
      let radar,
        closed = false;
      const observer = new IntersectionObserver(
        (entries) => {
          if (!closed && entries.some((e) => e.isIntersecting)) {
            observer.disconnect();
            radar = start();
          }
        },
        { rootMargin: "200px" },
      );
      observer.observe(root);
      disposeMap = () => {
        closed = true;
        observer.disconnect();
        radar?.();
      };
    }
  }
}

// The daily edition also serves a separate copy of app.js.
Object.assign(dictionary, {
  Sport: ["Spor", "Спорт"],
  War: ["Savaş", "Війна"],
});
document.addEventListener("DOMContentLoaded", () => {
  if (!sections.includes("Sport")) {
    sections.push("Sport");
    if (document.querySelector("#uaToggle")) render(false);
  }
});
function updateSections() {
  const bar = document.querySelector("nav div"),
    toggle = el("uaToggle");
  if (toggle) toggle.textContent = toggle.textContent.replace(/\s*▾/, "");
  for (const root of [bar, menu]) {
    for (const a of root.querySelectorAll("a")) {
      const path = decodeURIComponent(
        a.getAttribute("href") || "",
      ).toLowerCase();
      if (path.endsWith("section/kyiv")) a.remove();
      if (/section\/war[ -]in[ -]ukraine$/.test(path))
        a.textContent = tr("War");
    }
  }
  const links = [...bar.querySelectorAll("a")];
  if (toggle && links.length) {
    const left = document.createElement("span"),
      right = document.createElement("span");
    left.append(...links.slice(0, 5));
    right.append(...links.slice(5));
    bar.replaceChildren(left, toggle, right);
    bar.classList.add("sectionbar");
  }
  {
    const m = location.pathname
        .replace(/\/$/, "")
        .match(/^\/section\/([^/]+)$/),
      name = m && sections.find((x) => slug(x) === decodeURIComponent(m[1]));
    if (
      name &&
      name !== "Home" &&
      !new URLSearchParams(location.search).get("topic")
    )
      sectionPage(name);
  }
}
function sectionPage(name) {
  const page = main.querySelector(".page");
  if (!page) return;
  page.classList.add("sp");
  const isSport = name === "Sport";
  const cyrillic = /[\u0400-\u04FF]/;
  const uplCopy = {
    12422: {
      en: "Dynamo and Shakhtar close in on the UPL record for big wins over one opponent",
      tr: "Dinamo ve Shakhtar, bir rakibe karşı farklı galibiyetlerde UPL rekoruna yaklaştı",
    },
    12421: {
      en: "Ukrainian Premier League congratulates the National Olympic Committee on its 36th anniversary",
      tr: "Ukrayna Premier Ligi, Ulusal Olimpiyat Komitesi’nin 36. yılını kutladı",
    },
    12419: {
      en: "Ihor Perduta moves past Andriy Kyrlyk in the Ukrainian championship appearance ranking",
      tr: "Ihor Perduta, Ukrayna şampiyonası maç sayısında Andriy Kyrlyk’i geçti",
    },
    12420: {
      en: "Oleksandr Lysenko has died",
      tr: "Oleksandr Lysenko hayatını kaybetti",
    },
    12418: {
      en: "Three assistant referees retire after 505 Ukrainian Premier League matches",
      tr: "Üç yardımcı hakem, 505 Ukrayna Premier Lig maçının ardından kariyerini noktaladı",
    },
    12416: {
      en: "Vitaliy Ponomaryov earns his 50th coaching win in the Ukrainian Premier League",
      tr: "Vitaliy Ponomaryov, Ukrayna Premier Ligi’nde 50. teknik direktörlük galibiyetini aldı",
    },
    12417: {
      en: "Referee Maksym Kozyriatskyi takes charge of a milestone match in Rivne and retires from the UPL",
      tr: "Hakem Maksym Kozyriatskyi, Rivne’deki jübile maçının ardından UPL kariyerini tamamladı",
    },
    12415: {
      en: "Voting opens for the Ukrainian Premier League coach and player of December",
      tr: "Ukrayna Premier Ligi’nde aralık ayının teknik direktörü ve oyuncusu için oylama başladı",
    },
    12413: {
      en: "Ukrainian Premier League office badly damaged in a Russian strike",
      tr: "Ukrayna Premier Lig ofisi Rus saldırısında ağır hasar gördü",
    },
    12412: {
      en: "Obolon’s Oleh Slobodian scores the fastest penalty double in league history",
      tr: "Obolon’dan Oleh Slobodian, lig tarihinin en hızlı penaltı dublerini attı",
    },
  };
  const latinTitle = (item) => {
    if (!item) return "";
    const mapped = item.id && uplCopy[item.id];
    if (lang === "uk")
      return item.title_uk || item.title_ua || item.title || item.title_en || "";
    if (lang === "tr") {
      const trTitle = item.title_tr || item.titles?.tr || mapped?.tr || "";
      if (trTitle && !cyrillic.test(trTitle)) return trTitle;
    }
    const en = item.title_en || item.titles?.en || mapped?.en || "";
    if (en && !cyrillic.test(en)) return en;
    const raw = item.title || "";
    if (lang === "uk") return raw;
    return raw && !cyrillic.test(raw) ? raw : "";
  };
  const fmt = (d) => {
    const t = new Date(d + (String(d).length < 11 ? "T12:00:00Z" : ""));
    const h = (Date.now() - t) / 36e5;
    return h < 24 && String(d).length > 10
      ? Math.max(1, Math.round(h)) + "h"
      : t.toLocaleDateString(lang === "en" ? "en-GB" : lang, {
          day: "numeric",
          month: "short",
          timeZone: "Europe/Kyiv",
        });
  };
  const ph = ["navy", "slate", "pitch", "steel", "slate"];
  const soon = tr("No stories in this section yet.");
  const thumb = (x, i) =>
    x.ph
      ? '<div class="sp-ph sp-ph-grey"><span>' + esc(name) + "</span></div>"
      : hasPhoto(x.img)
        ? '<img src="' +
          esc(x.img) +
          '" alt="" width="960" height="540" decoding="async" loading="lazy" onerror="this.remove()">'
        : "";
  const meta = (x) =>
    x.ph
      ? "<small><span>" + esc(name) + "</span></small>"
      : "<small><span>" + esc(x.tag) + "</span> · " + x.when + "</small>";
  const open = (x, cls) =>
    x.ph
      ? '<div class="sp-card sp-soon ' + (cls || "") + '">'
      : '<article class="sp-card ' +
        (cls || "") +
        (hasPhoto(x.img) ? "" : " no-photo") +
        '"><a href="' +
        x.url +
        '"' +
        (x.ext ? ' target="_blank" rel="noopener noreferrer"' : "") +
        ">";
  const shut = (x) => (x.ph ? "</div>" : "</a>");
  const card = (x, i, cls) =>
    open(x, cls) +
    thumb(x, i) +
    "<b>" +
    esc(x.title) +
    "</b>" +
    (x.deck && cls === "sp-lead" ? "<p>" + esc(x.deck) + "</p>" : "") +
    meta(x) +
    shut(x) +
    (x.ph ? "" : shareBar(x) + "</article>");
  const text = (x) =>
    x.ph
      ? ""
      : '<div class="sp-text news"><a href="' +
        x.url +
        '"' +
        (x.ext ? ' target="_blank" rel="noopener noreferrer"' : "") +
        "><b>" +
        esc(x.title) +
        "</b>" +
        meta(x) +
        "</a>" +
        shareBar(x) +
        "</div>";
  const sub =
    '<nav class="sp-sub"><a href="/section/' +
    slug(name) +
    '" aria-current="page">' +
    esc(tr(name)) +
    '</a><a href="#sp-top">' +
    esc(tr("Top stories")) +
    '</a><a href="#sp-more">' +
    esc(tr("More news")) +
    '</a><a href="#sp-latest">' +
    esc(tr("Latest")) +
    '</a><a href="/contact">' +
    esc(tr("Contact")) +
    "</a></nav>";
  page.innerHTML =
    '<div class="sp-banner"><h1>' +
    esc(tr(name)) +
    "</h1></div>" +
    sub +
    '<div class="sp-body"></div>';
  const own = desk(name)
    .map((s) => ({
      id: s.id,
      rawTitle: latinTitle({ title: s.rawTitle, title_en: s.translations?.en?.title, title_tr: s.translations?.tr?.title, title_uk: s.translations?.uk?.title }) || s.rawTitle || "",
      title: latinTitle({ title: s.rawTitle, title_en: s.translations?.en?.title, title_tr: s.translations?.tr?.title, title_uk: s.translations?.uk?.title }) || s.rawTitle || "",
      deck: s.original?.deck || s.deck || "",
      url: href(s),
      img: hasPhoto(s) ? s.image : null,
      tag: s.topic || name,
      when: fmt(s.publishedAt),
    }))
    .filter((x) => x.title && (lang === "uk" || !cyrillic.test(x.title)));
  const done = (extra) => {
    const all = [...own, ...extra].filter((x) => x.title);
    if (!all.length) {
      page.querySelector(".sp-body").innerHTML =
        '<p class="sp-empty">' + esc(soon) + "</p>";
      return;
    }
    // Picture cards take stories with a photo first; the rest go to the text lists.
    const take = (n, pictures = true) => {
      const list = pictures ? all.filter((x) => hasPhoto(x.img)).slice(0, n) : [];
      list.push(...all.filter((x) => !list.includes(x)).slice(0, n - list.length));
      for (const x of list) all.splice(all.indexOf(x), 1);
      return list;
    };
    const lead = take(1),
      mid = take(2),
      side = take(4, false),
      row = take(5),
      more = take(7);
    const rest = all.splice(0);
    let h =
      '<span id="sp-top"></span><section class="sp-top">' +
      lead.map((x, i) => card(x, i, "sp-lead")).join("") +
      (mid.length
        ? '<div class="sp-mid">' +
          mid.map((x, i) => card(x, i + 1)).join("") +
          "</div>"
        : "") +
      (side.length
        ? '<div class="sp-side">' + side.map(text).join("") + "</div>"
        : "") +
      "</section>";
    if (row.length)
      h +=
        '<section class="sp-row">' +
        row.map((x, i) => card(x, i + 3)).join("") +
        "</section>";
    if (more.length)
      h +=
        '<h2 class="sp-h" id="sp-more">More ' +
        esc(tr(name)) +
        ' news</h2><section class="sp-more">' +
        card(more[0], 2, "sp-lead") +
        '<div class="sp-grid">' +
        more
          .slice(1)
          .map((x, i) => card(x, i + 4))
          .join("") +
        "</div></section>";
    if (rest.length)
      h +=
        '<h2 class="sp-h" id="sp-latest">' +
        esc(tr("More news & analysis")) +
        '</h2><section class="sp-list">' +
        rest.map(text).join("") +
        "</section>";
    h +=
      '<h2 class="sp-h">' +
      esc(tr("Things you need to know")) +
      '</h2><section class="sp-know">' +
      [
        ["/radar", tr("Live Radar"), "Radar", "navy"],
        ["/latest", tr("Latest news"), "Latest", "slate"],
        ["/editorial-standards", tr("Editorial standards"), "Standards", "steel"],
        ["/contact", tr("Contact"), "Contact", "pitch"],
      ]
        .map(
          ([u, t, b, c]) =>
            '<a class="sp-card" href="' +
            u +
            '"><div class="sp-ph sp-ph-' +
            c +
            '"><span>' +
            b +
            "</span></div><b>" +
            t +
            "</b></a>",
        )
        .join("") +
      "</section>";
    h +=
      '<h2 class="sp-h">' +
      esc(tr("Find us here")) +
      '</h2><section class="sp-social"><a href="https://t.me/thekyivfrontline" target="_blank" rel="noopener noreferrer"><i class="tg"><svg viewBox="0 0 24 24"><path d="M21.8 4.2 2.9 11.4c-.8.3-.8.8-.1 1l4.6 1.4 1.8 5.6c.2.6.6.7 1 .4l2.6-2.1 4.8 3.5c.6.4 1.1.2 1.2-.6l2.8-14.2c.2-1-.4-1.5-1.2-1.2z"/></svg></i>Telegram</a><a href="https://x.com/kyivfrontline" target="_blank" rel="noopener noreferrer"><i class="x"><svg viewBox="0 0 24 24"><path d="M14.6 10.4 21.9 2h-1.7l-6.4 7.1L8.6 2H2.2l7.7 10.7L2.2 22h1.7l6.8-7.6 5.4 7.6h6.4z"/></svg></i>X</a><a href="/rss.xml"><i class="rss"><svg viewBox="0 0 24 24"><circle cx="6" cy="18" r="2"/><path d="M4 11a9 9 0 0 1 9 9M4 4a16 16 0 0 1 16 16" fill="none" stroke="#141414" stroke-width="2.4"/></svg></i>RSS</a></section>';
    h +=
      '<div class="sp-findmore"><span>' +
      esc(tr("Find out more")) +
      '</span><a href="/about">' +
      esc(tr("About this edition")) +
      '</a><a href="/contact">' +
      esc(tr("Contact")) +
      "</a></div>";
    page.querySelector(".sp-body").innerHTML = h;
  };
  if (!isSport || window.prebuilding) return done([]);
  fetch("/data/sport.json", { signal: AbortSignal.timeout(10000) })
    .then((r) => r.json())
    .then((data) => {
      const league = (data.league || [])
        .map((x) => ({
          title: latinTitle(x),
          url: lang === "uk" ? x.url : String(x.url || "").replace("/ua/", "/en/"),
          ext: true,
          tag: "Ukrainian Premier League",
          badge: "UPL",
          when: fmt(x.date),
        }))
        .filter((x) => x.title);
      const ath = (data.athletes || [])
        .map((x) => ({
          title: latinTitle(x),
          url: x.url,
          ext: true,
          tag: "Ukraine Sport",
          badge: "UA Sport",
          when: fmt(x.date),
        }))
        .filter((x) => x.title);
      const mix = [];
      for (let i = 0; i < Math.max(league.length, ath.length); i++) {
        if (ath[i]) mix.push(ath[i]);
        if (league[i]) mix.push(league[i]);
      }
      done(mix);
    })
    .catch(() => done([]));
}

// Radar consistency: an oblast with an active drone/missile report is shown as under alert,
// even when the official alert feed is late. No AI: point-in-polygon on the oblast map.
(() => {
  if (window.__tkfAlertMerge) return;
  window.__tkfAlertMerge = true;
  const nativeFetch = window.fetch.bind(window);
  let geo,
    threatCache = { at: 0, list: [] };
  const getGeo = () =>
    geo ||
    (geo = nativeFetch("/data/geo/ukraine-oblasts.geojson")
      .then((r) => r.json())
      .catch(() => null));
  const getThreats = async (base) => {
    if (Date.now() - threatCache.at < 25000) return threatCache.list;
    try {
      const j = await nativeFetch(base + "/api/threats", {
        cache: "no-store",
      }).then((r) => r.json());
      threatCache = {
        at: Date.now(),
        list: (j.threats || []).filter(
          (t) => !t.expiresAt || Date.parse(t.expiresAt) > Date.now(),
        ),
      };
    } catch {}
    return threatCache.list;
  };
  const inRing = (x, y, ring) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i],
        [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
        c = !c;
    }
    return c;
  };
  const inGeom = (x, y, g) =>
    (g.type === "Polygon"
      ? [g.coordinates]
      : g.type === "MultiPolygon"
        ? g.coordinates
        : []
    ).some(
      (p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)),
    );
  const hotOblasts = async (base) => {
    const [g, list] = await Promise.all([getGeo(), getThreats(base)]);
    if (!g || !list.length) return [];
    const hit = new Set();
    for (const t of list)
      for (const f of g.features)
        if (typeof t.lon === "number" && inGeom(t.lon, t.lat, f.geometry)) {
          hit.add(f);
          break;
        }
    return [...hit];
  };
  const slug = (f) =>
    f.properties.name_en
      .toLowerCase()
      .replace(/ city$/, "")
      .replace(/[^a-z]+/g, "-")
      .replace(/-$/, "");
  window.fetch = async (input, init) => {
    const res = await nativeFetch(input, init);
    try {
      const u = new URL(
        typeof input === "string" ? input : input.url,
        location.href,
      );
      const isAlerts = /\/api\/alerts$/.test(u.pathname),
        isThreatMap = /\/data\/threats\.json$/.test(u.pathname);
      if (!res.ok || !(isAlerts || isThreatMap)) return res;
      const base = u.origin === location.origin ? location.origin : u.origin;
      const data = await res.clone().json();
      const hot = await hotOblasts(base);
      if (!hot.length) return res;
      if (isAlerts && Array.isArray(data.regions)) {
        for (const f of hot) {
          const uid = String(f.properties.uid);
          const r = data.regions.find((x) => String(x.uid) === uid);
          if (r) {
            if (r.status !== "full") r.status = "full";
          } else data.regions.push({ uid, status: "full" });
        }
      }
      if (isThreatMap && data.regions) {
        for (const f of hot) {
          const k = slug(f);
          const r = data.regions[k];
          if (r) r.alert_active = true;
        }
      }
      return new Response(JSON.stringify(data), {
        status: res.status,
        headers: { "Content-Type": "application/json" },
      });
    } catch {
      return res;
    }
  };
})();
