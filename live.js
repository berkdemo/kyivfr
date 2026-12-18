const el = (id) => document.getElementById(id);
function preference(key, value) {
  try {
    if (value) localStorage.setItem("kf-" + key, value);
    return localStorage.getItem("kf-" + key);
  } catch {
    return null;
  }
}
const lang = ["tr", "uk"].includes(preference("language"))
  ? preference("language")
  : "en";
document.documentElement.lang = lang;
el("lang").value = lang;
el("lang").onchange = (e) => {
  preference("language", e.target.value);
  location.reload();
};
const dictionary = {
  "News desk": ["Haber akışı", "Стрічка новин"],
  "Latest news": ["Son haberler", "Останні новини"],
  Home: ["Ana sayfa", "Головна"],
  "War in Ukraine": ["Ukrayna’da savaş", "Війна в Україні"],
  Kyiv: ["Kıyiv", "Київ"],
  Defense: ["Savunma", "Оборона"],
  Energy: ["Enerji", "Енергетика"],
  Diplomacy: ["Diplomasi", "Дипломатія"],
  Economy: ["Ekonomi", "Економіка"],
  "Black Sea": ["Karadeniz", "Чорне море"],
  Culture: ["Kültür", "Культура"],
  Search: ["Ara", "Пошук"],
  Saved: ["Kayıtlı", "Збережене"],
  Sections: ["Bölümler", "Розділи"],
  "Saved stories": ["Kaydedilenler", "Збережені статті"],
  "Save story": ["Kaydet", "Зберегти"],
  "Remove from saved": ["Kaydı kaldır", "Вилучити зі збережених"],
  "Larger text": ["Yazıyı büyüt", "Збільшити текст"],
  "Copy link": ["Bağlantıyı kopyala", "Копіювати посилання"],
  "Link copied": ["Kopyalandı", "Скопійовано"],
  "Open menu": ["Menüyü aç", "Відкрити меню"],
  "Close menu": ["Kapat", "Закрити меню"],
  "About this edition": ["Bu sayı hakkında", "Про випуск"],
  "In focus": ["Gündem", "У фокусі"],
  "Archive · English": ["Arşiv · İngilizce", "Архів · Англійською"],
  "Read next": ["Sıradaki haberler", "Читайте також"],
  "View all →": ["Tümü →", "Усі →"],
  "Editors’ picks": ["Editörün seçtikleri", "Вибір редакції"],
  "Search articles": ["Haberleri ara", "Пошук статей"],
  "Search by topic or keyword": ["Arşivde ara", "Пошук в архіві"],
  Light: ["Gündüz", "Світла"],
  Dark: ["Gece", "Темна"],
  "Checking…": ["Kontrol ediliyor…", "Перевірка…"],
  "Last checked": ["Son kontrol", "Перевірено"],
  "Offline · saved headlines": [
    "Çevrimdışı · kayıtlı başlıklar",
    "Офлайн · збережені заголовки",
  ],
  "Feed unavailable": ["Akışa erişilemiyor", "Стрічка недоступна"],
  "Rates unavailable": ["Kurlar alınamadı", "Курси недоступні"],
  "Buy / sell": ["Alış / satış", "Купівля / продаж"],
  Official: ["Resmî", "Офіційний"],
  "Back to top": ["Başa dön", "Вгору"],
  "Selected story": ["Seçilen haber", "Обрана стаття"],
  All: ["Tümü", "Усі"],
  "All headlines →": ["Tüm haberler →", "Усі новини →"],
  "Air defense": ["Hava savunması", "ППО"],
  "Energy security": ["Enerji güvenliği", "Енергобезпека"],
  "EU accession": ["AB üyeliği", "Вступ до ЄС"],
  "No matching stories. Try a shorter search.": [
    "Eşleşen haber yok.",
    "Збігів немає.",
  ],
  "Select “Save story” on an article to read it later on this device.": [
    "Daha sonra okumak için haberde Kaydet düğmesine bas.",
    "Виберіть «Зберегти» на сторінці статті.",
  ],
};
function tr(key) {
  return dictionary[key]?.[lang === "tr" ? 0 : lang === "uk" ? 1 : 2] || key;
}
function localize() {
  if (lang === "en") return;
  for (const root of document.querySelectorAll(
    "header,nav,main,footer,dialog,.topics",
  )) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode,
        k = n.data.trim();
      if (k && tr(k) !== k) n.data = n.data.replace(k, tr(k));
    }
    for (const attr of ["aria-label", "placeholder"])
      for (const node of root.querySelectorAll("[" + attr + "]"))
        node.setAttribute(attr, tr(node.getAttribute(attr)));
  }
}
function theme(dark) {
  document.documentElement.dataset.theme = dark ? "night" : "day";
  el("mode").textContent = dark ? "☀ " + tr("Light") : "☾ " + tr("Dark");
  el("mode").onclick = () => {
    preference("theme", dark ? "day" : "night");
    theme(!dark);
  };
}
theme(
  (preference("theme") ||
    (matchMedia("(prefers-color-scheme: dark)").matches ? "night" : "day")) ===
    "night",
);
const stampDate = (ts) =>
  new Date(ts).toLocaleString(lang, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Kyiv",
  });
let messages = [],
  headlines = [],
  statusText = tr("Checking…");
function displayWire() {
  const all = location.hash === "#latest";
  el("wire").hidden = !!location.hash && !all;
  el("wiretitle").textContent = tr("News desk");
  el("fresh").textContent = statusText;
  el("allwire").hidden = all || headlines.length <= 4;
  el("allwire").textContent = tr("All headlines →");
  for (const [id, items] of [
    ["channel", messages],
    ["dispatch", headlines],
  ])
    el(id).replaceChildren(
      ...items.slice(0, all ? 24 : 4).map((item) => {
        const a = document.createElement("a");
        a.href = item.link;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        const img = new Image();
        img.src = "media/kf.webp";
        img.alt = "";
        const source = document.createElement("b");
        source.append(img, item.publisher + " ↗");
        const h = document.createElement("h3");
        h.textContent = item.title;
        const date = document.createElement("time");
        date.textContent = stampDate(item.date) + " · " + tr("Kyiv");
        a.append(source, h, date);
        return a;
      }),
    );
}
async function refreshChannel() {
  try {
    const r = await fetch("/api/channel");
    if (!r.ok) throw Error();
    const x = await r.json();
    messages = x.data;
    el("tgstatus").textContent = x.stale
      ? tr("Offline · saved headlines")
      : tr("Last checked") + " " + stampDate(x.ts) + " · " + tr("Kyiv");
  } catch {
    el("tgstatus").textContent = tr(
      messages.length ? "Offline · saved headlines" : "Feed unavailable",
    );
  }
  displayWire();
}
async function refresh() {
  refreshChannel();
  try {
    const r = await fetch("/api/feed/" + lang);
    if (!r.ok) throw Error();
    const x = await r.json();
    headlines = x.data;
    statusText = x.stale
      ? tr("Offline · saved headlines")
      : tr("Last checked") + " " + stampDate(x.ts) + " · " + tr("Kyiv");
  } catch {
    statusText = tr(
      headlines.length ? "Offline · saved headlines" : "Feed unavailable",
    );
  }
  displayWire();
}
async function rates() {
  const a = el("rates");
  try {
    const r = await fetch("/api/rates");
    if (!r.ok) throw Error();
    const x = await r.json(),
      { bank, rates, date } = x.data,
      nbu = bank === "NBU";
    a.href = nbu
      ? "https://bank.gov.ua/ua/markets/exchangerates"
      : "https://api.monobank.ua/bank/currency";
    a.textContent =
      rates
        .map(
          (values, i) =>
            (i ? "€ EUR " : "$ USD ") +
            values.map((v) => v.toFixed(2)).join(" / "),
        )
        .join("   ·   ") + " UAH";
    const info = document.createElement("small");
    info.textContent =
      bank +
      " · " +
      tr(nbu ? "Official" : "Buy / sell") +
      " · " +
      (nbu ? date : stampDate(date)) +
      (x.stale ? " · ⚠" : "");
    a.append(info);
  } catch {
    a.textContent = "USD / EUR · " + tr("Rates unavailable");
  }
}
refresh();
rates();
setInterval(() => {
  if (!document.hidden) refresh();
}, 120000);
setInterval(() => {
  if (!document.hidden) rates();
}, 1800000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    refresh();
    rates();
  }
});
