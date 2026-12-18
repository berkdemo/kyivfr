const el = (id) => document.getElementById(id);
function preference(key, value) {
  try {
    if (value) localStorage.setItem("kf-" + key, value);
    return localStorage.getItem("kf-" + key);
  } catch {
    return null;
  }
}
const supported = ["en", "tr", "uk"];
function initialLanguage() {
  const requested = new URLSearchParams(location.search).get("lang");
  return [requested, preference("language"), "en"].find((l) =>
    supported.includes(l),
  );
}
let lang = initialLanguage();
const dictionary = {
  Language: ["Dil", "Мова"],
  Subscribe: ["Abone ol", "Підписатися"],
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
Object.assign(dictionary, {
  Personnel: ["Personel", "Особовий склад"],
  Tanks: ["Tank", "Танки"],
  Artillery: ["Topçu", "Артилерія"],
  Armored: ["Zırhlı", "Бронетехніка"],
  Aircraft: ["Uçak", "Літаки"],
  Helicopters: ["Helikopter", "Гелікоптери"],
  Ships: ["Gemi", "Кораблі"],
  Drones: ["İHA", "БПЛА"],
  "ESTIMATED RUSSIAN LOSSES": ["TAHMİNİ RUS KAYIPLARI", "ОРІЄНТОВНІ ВТРАТИ РФ"],
  "Source & notes": ["Kaynak ve notlar", "Джерело й примітки"],
  "Ukrainian General Staff estimates": [
    "Ukrayna Genelkurmayı tahmini",
    "Оцінка Генштабу ЗСУ",
  ],
  "since 24 Feb 2022": ["24 Şubat 2022’den beri", "з 24 лютого 2022"],
  "Red figures show reported increases over the previous day. Personnel includes killed and wounded. Armored vehicles exclude tanks. Ships include boats and exclude submarines. The drone count covers operational and tactical UAVs.":
    [
      "Kırmızı rakamlar günlük artıştır. Personel, ölü ve yaralıları içerir. Zırhlı araçlara tanklar dahil değildir. Gemilere botlar dahil, denizaltılar hariçtir. İHA sayısı operasyonel ve taktik araçları kapsar.",
      "Червоні числа показують добовий приріст. Особовий склад включає загиблих і поранених. Бронетехніка не включає танки. До кораблів зараховано катери, але не підводні човни. Враховано БПЛА оперативно-тактичного рівня.",
    ],
  "These estimates have not been independently verified.": [
    "Bu tahminler bağımsız olarak doğrulanmadı.",
    "Оцінки не мають незалежного підтвердження.",
  ],
  "Official report": ["Resmî rapor", "Офіційне зведення"],
  "Daily edition": ["Günlük sayı", "Щоденний випуск"],
  "For readers": ["Okurlar için", "Читачам"],
  "Top Stories": ["Manşetler", "Головне"],
  "Latest News": ["Son haberler", "Останні новини"],
  "Back to top": ["Başa dön", "Вгору"],
  "Ukraine in focus": ["Ukrayna gündemi", "У фокусі Україна"],
  News: ["Haberler", "Новини"],
  Report: ["Haber", "Репортаж"],
  Analysis: ["Analiz", "Аналіз"],
  Brief: ["Kısa haber", "Коротко"],
  "Live Update": ["Anlık gelişme", "Оновлення"],
  "min read": ["dk okuma", "хв читання"],
  Updated: ["Güncellendi", "Оновлено"],
  "Clear all": ["Tümünü temizle", "Очистити все"],
  Share: ["Paylaş", "Поділитися"],
  All: ["Tümü", "Усі"],
  Newest: ["En yeni", "Спочатку нові"],
  Relevance: ["İlgi düzeyi", "За відповідністю"],
  Date: ["Tarih", "Дата"],
  Sort: ["Sırala", "Порядок"],
  "Selected story": ["Seçilen haber", "Обрана стаття"],
  "All stories": ["Tüm haberler", "Усі новини"],
  "Full coverage →": ["Tüm gelişmeler →", "Усі матеріали →"],
  "Latest news →": ["Son haberler →", "Останні новини →"],
  "Reported by": ["Haber kaynağı", "Джерело"],
  "Photo by": ["Fotoğraf", "Фото"],
  "Illustrative photograph": ["Temsili fotoğraf", "Ілюстративне фото"],
  "Read the original report at": ["Orijinal haber", "Оригінал публікації"],
  "Source publication time shown in Kyiv time": [
    "Kaynak saati Kıyiv saatine göre gösterilir",
    "Час публікації джерела вказано за Києвом",
  ],
  Masthead: ["Künye", "Вихідні дані"],
  "Publisher / legal entity": [
    "Yayıncı / tüzel kişi",
    "Видавець / юридична особа",
  ],
  "Editor-in-chief / team": [
    "Genel yayın yönetmeni / ekip",
    "Головний редактор / команда",
  ],
  "Registered city": ["Kayıtlı şehir", "Місто реєстрації"],
  "Editorial contact": ["Yayın iletişimi", "Контакти редакції"],
  "Not supplied": ["Belirtilmedi", "Не вказано"],
  "Editorial standards": ["Yayın ilkeleri", "Редакційні стандарти"],
  Sourcing: ["Kaynak politikası", "Джерела"],
  Corrections: ["Düzeltmeler", "Виправлення"],
  "We distinguish factual reporting from analysis and label estimates.": [
    "Haber ve analizi ayırır, tahminleri belirtiriz.",
    "Відрізняємо факти від аналізу й позначаємо оцінки.",
  ],
  "Each summary links to its source. Stock photos are illustrative.": [
    "Her özet kaynağına bağlantı verir. Stok fotoğraflar temsilidir.",
    "Кожен огляд містить посилання на джерело. Стокові фото є ілюстраціями.",
  ],
  "Send the article link and supporting evidence to the editorial team. We review reports and mark substantive changes with an update time.":
    [
      "Haber bağlantısını ve kanıtları editörlere iletin. Bildirimleri inceleyip önemli değişikliklerin saatini belirtiriz.",
      "Надішліть редакції посилання на статтю та докази. Ми перевіряємо повідомлення й зазначаємо час суттєвих змін.",
    ],
  "Privacy & saved stories": [
    "Gizlilik ve kayıtlar",
    "Приватність і збережені статті",
  ],
  "Sources & imagery": ["Kaynaklar ve görseller", "Джерела й фото"],
  "Search runs in this browser. Bookmarks stay on this device. To delete a bookmark, open the article and select “Remove from saved”.":
    [
      "Arama tarayıcıda çalışır. Kayıtlar cihazda kalır. Silmek için haberde Kaydı kaldır düğmesine basın.",
      "Пошук працює в браузері. Закладки зберігаються на пристрої. Для видалення відкрийте статтю й виберіть «Вилучити зі збережених».",
    ],
});
function localize() {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const n = walk.currentNode;
    if (n.parentElement.closest("script,style,article .copy,.loss")) continue;
    const key = n.data.trim();
    if (Object.hasOwn(dictionary, key)) n.data = n.data.replace(key, tr(key));
  }
  for (const attr of ["aria-label", "placeholder"])
    for (const node of document.querySelectorAll("[" + attr + "]"))
      node.setAttribute(attr, tr(node.getAttribute(attr)));
}
function losses(data) {
  const region = document.querySelector(".loss");
  region.querySelector("h2").textContent = tr("ESTIMATED RUSSIAN LOSSES");
  const format = (n) => n.toLocaleString(lang);
  const keys = [
    "Personnel",
    "Tanks",
    "Artillery",
    "Armored",
    "Aircraft",
    "Helicopters",
    "Ships",
    "Drones",
  ];
  region.querySelectorAll(".stat").forEach((node, i) => {
    const key = keys[i],
      d = data.deltas[key];
    node.querySelector("b").innerHTML =
      tr(key) + (d ? " <em>+" + format(d) + "</em>" : "");
    node.querySelector("strong").textContent = format(data.totals[key]);
  });
  const date = day(data.date);
  region.querySelector("summary").innerHTML =
    "<span>" +
    date +
    " · " +
    tr("Ukrainian General Staff estimates") +
    '<i style="font-style:normal"> ' +
    tr("since 24 Feb 2022") +
    "</i></span><b>" +
    tr("Source & notes") +
    "</b>";
  const [a, b] = region.querySelectorAll("p");
  a.textContent =
    day("2022-02-24") +
    " – " +
    date +
    ". " +
    tr(
      "Red figures show reported increases over the previous day. Personnel includes killed and wounded. Armored vehicles exclude tanks. Ships include boats and exclude submarines. The drone count covers operational and tactical UAVs.",
    );
  b.innerHTML =
    tr("These estimates have not been independently verified.") +
    ' <a target="_blank" rel="noopener" href="' +
    safe(data.sourceUrl) +
    '">' +
    tr("Official report") +
    "</a>.";
  const link = document.querySelector(".edition details:last-child a");
  link.href = safe(data.sourceUrl);
  link.textContent = tr("Official report") + " · " + date;
}
