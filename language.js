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
  Technology: ["Teknoloji", "Технології"],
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
  "Figures as of": ["Rakamlar:", "Дані станом на"],
  "Daily update delayed": ["Günlük güncelleme gecikti", "Щоденне оновлення затримується"],
  "Loss figures unavailable": ["Kayıp rakamları yok", "Дані про втрати недоступні"],
  "Illustrative photo · Click to enlarge": [
    "Temsili fotoğraf · Büyütmek için tıklayın",
    "Ілюстративне фото · Натисніть, щоб збільшити",
  ],
  "Skip to content": ["İçeriğe geç", "Перейти до вмісту"],
  Unavailable: ["Yok", "Немає даних"],
  Delayed: ["Gecikmeli", "Затримка"],
  Updated: ["Güncellendi", "Оновлено"],
  "Top stories": ["Manşetler", "Головне"],
  "More news": ["Diğer haberler", "Більше новин"],
  Latest: ["Son haberler", "Останні"],
  "More news & analysis": ["Diğer haberler ve analiz", "Більше новин і аналітики"],
  "Things you need to know": ["Bilmeniz gerekenler", "Що варто знати"],
  "Find us here": ["Bizi takip edin", "Ми тут"],
  "Find out more": ["Daha fazla", "Докладніше"],
  "No stories in this section yet.": [
    "Bu bölümde henüz haber yok.",
    "У цьому розділі поки немає матеріалів.",
  ],
  "Most read": ["En çok okunanlar", "Найпопулярніше"],
  "Show more news": ["Daha fazla haber", "Більше новин"],
  "Show less": ["Daha az göster", "Згорнути"],
  "Filter by desk": ["Masaya göre filtrele", "Фільтр за розділом"],
  "At a glance": ["Kısaca", "Коротко"],
  "Related coverage": ["İlgili haberler", "Пов’язані матеріали"],
  Copied: ["Kopyalandı", "Скопійовано"],
  "Follow The Kyiv Frontline": [
    "The Kyiv Frontline’ı takip edin",
    "Стежте за The Kyiv Frontline",
  ],
  "Reporting from Kyiv, with live air-alert and power-outage monitoring.": [
    "Kıyiv’den haberler; canlı hava alarmı ve kesinti takibi.",
    "Репортажі з Києва та живий моніторинг тривог і відключень.",
  ],
  "The Kyiv Frontline": ["The Kyiv Frontline", "The Kyiv Frontline"],
  War: ["Savaş", "Війна"],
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
  Photo: ["Fotoğraf", "Фото"],
  "cropped and resized": ["kırpıldı ve boyutlandırıldı", "обрізано та змінено розмір"],
  "Illustrative photograph": ["Temsili fotoğraf", "Ілюстративне фото"],
  "Read the original report at": ["Orijinal haber", "Оригінал публікації"],
  Source: ["Kaynak", "Джерело"],
  References: ["Kaynaklar", "Джерела"],
  "More from": ["Daha fazlası:", "Більше з розділу"],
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
  if (!region) return;
  region.querySelector("h2").textContent = tr("ESTIMATED RUSSIAN LOSSES");
  const freshness = region.querySelector(".freshness");
  const stamp = data?.date;
  const ageDays = stamp
    ? Math.floor((Date.now() - Date.parse(stamp + "T12:00:00Z")) / 86400000)
    : null;
  region.classList.toggle("is-unavailable", !data?.totals);
  region.classList.toggle("is-delayed", Number.isFinite(ageDays) && ageDays > 1);
  if (freshness) {
    freshness.hidden = false;
    if (!data?.totals)
      freshness.textContent = tr("Loss figures unavailable");
    else if (ageDays > 1)
      freshness.textContent =
        tr("Figures as of") +
        " " +
        day(stamp) +
        " · " +
        tr("Daily update delayed");
    else
      freshness.textContent = tr("Figures as of") + " " + day(stamp);
  }
  if (!data?.totals) return;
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
  const [a, b] = region.querySelectorAll(".basis p");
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
  if (link) {
    link.href = safe(data.sourceUrl);
    link.textContent = tr("Official report") + " · " + date;
  }
}
for (const line of `Live Radar|Canlı radar|Радар наживо
Air alerts & reported threats|Hava alarmları ve bildirilen tehditler|Повітряні тривоги та повідомлення
Full screen radar|Tam ekran radar|Радар на весь екран
Connecting|Bağlanıyor|З’єднання
Reconnecting|Yeniden bağlanıyor|Повторне з’єднання
Live|Canlı|Наживо
Refresh|Yenile|Оновити
Reset view|Görünümü sıfırla|Початковий вигляд
Center on Kyiv|Kıyiv’e git|До Києва
Editorial Light|Açık harita|Світла мапа
Tactical Dark|Koyu harita|Темна мапа
Satellite|Uydu|Супутник
Map style|Harita türü|Стиль мапи
Zoom in|Yakınlaştır|Збільшити
Zoom out|Uzaklaştır|Зменшити
Full alerts|Tam alarm|Повні
Partial|Kısmi|Часткові
No alert|Alarm yok|Без тривоги
Threats|Tehditler|Загрози
Alerts|Alarmlar|Тривоги
Layers & legend|Katmanlar ve lejant|Шари й легенда
Regions|Bölgeler|Регіони
Districts|İlçeler|Райони
Aerial threats|Hava tehditleri|Повітряні загрози
Heading vectors|Yön çizgileri|Вектори напрямку
No-alert tint|Alarmsız bölge rengi|Колір без тривоги
Sound for watched regions|İzlenen bölgelerde ses|Звук для обраних регіонів
Air raid alert|Hava saldırısı alarmı|Повітряна тривога
Partial alert|Kısmi alarm|Часткова тривога
No active alert|Aktif alarm yok|Немає активної тривоги
Occupied / special status|İşgal altında / özel durum|Окупація / особливий статус
Unknown|Bilinmiyor|Невідомо
Artillery threat|Topçu tehdidi|Загроза артобстрілу
Urban combat|Sokak çatışması|Вуличні бої
Chemical threat|Kimyasal tehdit|Хімічна загроза
Nuclear threat|Nükleer tehdit|Ядерна загроза
Strike UAV|Saldırı İHA’sı|Ударний БпЛА
Cruise missile|Seyir füzesi|Крилата ракета
Ballistic missile|Balistik füze|Балістична ракета
Guided bomb|Güdümlü bomba|Керована авіабомба
Recon UAV|Keşif İHA’sı|Розвідувальний БпЛА
Watch region|Bölgeyi izle|Стежити за регіоном
Watching|İzleniyor|В обраному
Filter region or district|Bölge veya ilçe ara|Пошук області чи району
Nothing reported|Bildirim yok|Немає повідомлень
Unavailable|Erişilemiyor|Недоступно
No matches|Sonuç yok|Нічого не знайдено
Toggle panel|Paneli aç veya kapat|Перемкнути панель
Close|Kapat|Закрити
Reported heading|Bildirilen yön|Повідомлений напрямок
Reports show approximate areas, not verified flight paths. Follow official civil defense instructions and local sirens.|Bildirimler yaklaşık bölgelerdir, doğrulanmış uçuş yolları değildir. Resmî sivil savunma talimatlarına ve yerel sirenlere uyun.|Повідомлення показують приблизні райони, а не перевірені траєкторії. Виконуйте вказівки цивільного захисту та реагуйте на місцеві сирени.
Boundary map|Sınır haritası|Мапа меж
Map of Ukraine|Ukrayna haritası|Мапа України
Use buttons to zoom|Yakınlaştırmak için düğmeleri kullanın|Масштаб змінюється кнопками
min ago|dk önce|хв тому
s ago|sn önce|с тому
War in Ukraine & Defense|Ukrayna’da savaş ve savunma|Війна в Україні та оборона
Energy & Economy|Enerji ve ekonomi|Енергетика та економіка
In focus & analysis|Gündem ve analiz|У фокусі та аналітика
Culture & Society|Kültür ve toplum|Культура та суспільство
Newsroom wire|Haber akışı|Стрічка новин
Load more stories|Daha fazla haber yükle|Завантажити більше
View all Defense|Tüm savunma haberleri|Усі новини оборони
Advertisement|Reklam|Реклама
Background|Arka plan|Контекст
Frontline & War|Cephe ve savaş|Фронт і війна
Ukraine Regions|Ukrayna bölgeleri|Регіони України
Live Ukraine|Canlı Ukrayna|Україна наживо
Politics & Diplomacy|Siyaset ve diplomasi|Політика і дипломатія
World & Economy|Dünya ve ekonomi|Світ і економіка
About The Kyiv Frontline|The Kyiv Frontline hakkında|Про The Kyiv Frontline
Strikes|Saldırılar|Удари
All regions|Tüm bölgeler|Усі регіони
Power outage schedules|Kesinti takvimi|Графіки відключень
Economy · FX & fuel|Ekonomi · Döviz ve yakıt|Економіка · Валюта та пальне
Regional pulse|Bölge haberleri|Новини регіонів
NATO|NATO|НАТО
Washington|Washington|Вашингтон
Baltics|Baltık ülkeleri|Балтія
Israel|İsrail|Ізраїль
Sanctions|Yaptırımlar|Санкції
Russia|Rusya|Росія
Europe|Avrupa|Європа
FOLLOW THE KYIV FRONTLINE|THE KYIV FRONTLINE’İ TAKİP EDİN|СТЕЖТЕ ЗА THE KYIV FRONTLINE
Join on Telegram|Telegram’da katılın|Долучитися в Telegram
Terms of use|Kullanım koşulları|Умови використання
Privacy policy|Gizlilik politikası|Політика конфіденційності
Contact|İletişim|Контакт
Sitemap|Site haritası|Мапа сайту
Send a tip|İpucu gönderin|Надіслати новину
Search The Kyiv Frontline|The Kyiv Frontline’de ara|Пошук у The Kyiv Frontline
Search The Kyiv Frontline...|The Kyiv Frontline’de ara...|Пошук у The Kyiv Frontline...
Loss totals on the homepage are Ukrainian General Staff estimates. They are labeled as unverified.|Ana sayfadaki kayıp toplamları Ukrayna Genelkurmayı tahminleridir ve doğrulanmamış olarak işaretlenir.|Підсумки втрат на головній сторінці є оцінками Генштабу ЗСУ. Вони позначені як неперевірені.
The live radar, power schedules, and currency and fuel figures are monitoring views. During an alert, follow local sirens and official instructions.|Canlı radar, kesinti takvimleri ile döviz ve yakıt verileri izleme ekranlarıdır. Alarm sırasında yerel sirenlere ve resmî talimatlara uyun.|Живий радар, графіки відключень і дані про валюту та пальне є моніторингом. Під час тривоги виконуйте вказівки влади та реагуйте на місцеві сирени.
A correction keeps the original address and publication time. When a story changes, the article shows an update time in Kyiv time.|Düzeltme özgün adresi ve yayımlanma saatini korur. Haber değişirse makalede Kıyiv saatiyle güncelleme zamanı görünür.|Виправлення зберігає початкову адресу й час публікації. Якщо матеріал змінено, на сторінці показано час оновлення за Києвом.
Send a tip, a correction, or a press question to the newsroom.|Haber ipucu, düzeltme veya basın sorusu için yazın.|Надішліть новину, виправлення або запит преси до редакції.
Use Telegram for news tips. Do not send sensitive personal documents through an open channel.|Haber ipuçları için Telegram’ı kullanın. Hassas kişisel belgeleri açık bir kanaldan göndermeyin.|Для новинних повідомлень використовуйте Telegram. Не надсилайте чутливі особисті документи відкритим каналом.
Last updated: 23 December 2026|Son güncelleme: 23 Aralık 2026|Останнє оновлення: 23 грудня 2026 року
This policy covers this website and The Kyiv Frontline mobile app. Neither needs an account.|Bu politika bu web sitesini ve The Kyiv Frontline mobil uygulamasını kapsar. İkisi için de hesap gerekmez.|Ця політика стосується цього сайту та мобільного застосунку The Kyiv Frontline. Для жодного з них не потрібен обліковий запис.
The mobile app|Mobil uygulama|Мобільний застосунок
Your followed places, outage groups, language and saved stories are kept on your phone, with a copy of the latest news and schedules. Deleting the app removes them from the phone. Your phone's own backup may keep a copy.|Takip ettiğiniz yerler, kesinti gruplarınız, diliniz ve kaydettiğiniz haberler, son haberlerin ve takvimlerin bir kopyasıyla birlikte telefonunuzda tutulur. Uygulamayı silince bunlar da telefondan silinir. Telefonunuzun kendi yedeğinde bir kopya kalabilir.|Ваші місця, групи відключень, мова та збережені матеріали зберігаються на телефоні разом із копією останніх новин і графіків. Якщо видалити застосунок, вони зникнуть із телефону. Копія може залишитися в резервній копії самого телефону.
The app does not ask for your location. You choose the places yourself.|Uygulama konumunuzu istemez. Yerleri kendiniz seçersiniz.|Застосунок не запитує ваше місцеперебування. Місця ви обираєте самі.
If you turn on outage notifications, our server stores a notification token that identifies the app on your phone, your app language, and the name, region, outage group and notification choices of each place you turned them on for. It does not store your name, email address or phone number. We use this data only to send the notifications you asked for.|Kesinti bildirimlerini açarsanız sunucumuz şunları saklar: telefonunuzdaki uygulamayı tanımlayan bir bildirim kimliği, uygulama diliniz ve bildirim açtığınız her yerin adı, bölgesi, kesinti grubu ve bildirim tercihleri. Adınız, e-posta adresiniz veya telefon numaranız saklanmaz. Bu verileri yalnızca istediğiniz bildirimleri göndermek için kullanırız.|Якщо ви вмикаєте сповіщення про відключення, наш сервер зберігає токен сповіщень, який ідентифікує застосунок на вашому телефоні, мову застосунку, а також назву, область, групу відключень і налаштування сповіщень для кожного місця, де ви їх увімкнули. Ваше ім'я, електронна адреса та номер телефону не зберігаються. Ці дані ми використовуємо лише для надсилання потрібних вам сповіщень.
Notifications are delivered through Expo and then Apple or Google. They receive the token and the text of the notification.|Bildirimler Expo ve ardından Apple veya Google üzerinden iletilir. Bu şirketler bildirim kimliğini ve bildirimin metnini alır.|Сповіщення доставляються через Expo, а потім через Apple або Google. Ці компанії отримують токен і текст сповіщення.
To delete this data from our server, turn off all reminders and change alerts inside the app while you are online. Turning notifications off only in your phone's settings does not delete it. If you delete the app, we remove the data once the delivery service tells us the app is gone. Database backups can keep deleted data for up to 30 days.|Bu verileri sunucumuzdan silmek için internete bağlıyken uygulamadaki tüm hatırlatmaları ve değişiklik bildirimlerini kapatın. Bildirimleri yalnızca telefon ayarlarından kapatmak verileri silmez. Uygulamayı silerseniz, iletim hizmeti uygulamanın kaldırıldığını bildirince verileri sileriz. Silinen veriler veritabanı yedeklerinde 30 güne kadar kalabilir.|Щоб видалити ці дані з нашого сервера, вимкніть у застосунку всі нагадування та сповіщення про зміни, коли є інтернет. Якщо вимкнути сповіщення лише в налаштуваннях телефону, дані не видаляться. Якщо ви видалите застосунок, ми видалимо дані, щойно служба доставлення повідомить, що застосунку більше немає. У резервних копіях бази даних видалені дані можуть зберігатися до 30 днів.
The app loads earthquake and disaster reports directly from USGS and GDACS. For places in the United States it also asks the US National Weather Service for warnings, using the coordinates of the city you follow, not your position. These services see your IP address.|Uygulama deprem ve afet bilgilerini doğrudan USGS ve GDACS'ten yükler. ABD'deki yerler için ABD Ulusal Hava Servisi'nden de uyarı alır. Bunun için sizin konumunuzu değil, takip ettiğiniz şehrin koordinatlarını gönderir. Bu hizmetler IP adresinizi görür.|Застосунок завантажує дані про землетруси та стихійні лиха безпосередньо з USGS і GDACS. Для місць у США він також запитує попередження в Національної метеослужби США за координатами обраного вами міста, а не за вашим місцеперебуванням. Ці служби бачать вашу IP-адресу.
The app has no ads and no analytics. We do not sell app data or share it for advertising.|Uygulamada reklam ve analitik yoktur. Uygulama verilerini satmayız ve reklam amacıyla paylaşmayız.|У застосунку немає реклами та аналітики. Ми не продаємо дані застосунку й не передаємо їх для реклами.
This website|Bu web sitesi|Цей сайт
Search runs in your browser. Saved stories, your language, radar settings and outage group also stay in your browser. Clearing the site's data removes them.|Arama tarayıcınızda çalışır. Kaydettiğiniz haberler, diliniz, radar ayarlarınız ve kesinti grubunuz da tarayıcınızda kalır. Site verilerini temizleyince silinirler.|Пошук працює у вашому браузері. Збережені матеріали, мова, налаштування радара та група відключень також залишаються в браузері. Вони зникнуть, якщо очистити дані сайту.
We count visits with Cloudflare Web Analytics, which does not use cookies. Google Analytics loads and sets its cookies only if you accept it. You can change your choice at the bottom of any page.|Ziyaretleri çerez kullanmayan Cloudflare Web Analytics ile sayarız. Google Analytics yalnızca siz kabul ederseniz yüklenir ve çerezlerini kaydeder. Tercihinizi her sayfanın altından değiştirebilirsiniz.|Ми підраховуємо відвідування за допомогою Cloudflare Web Analytics, що не використовує файлів cookie. Google Analytics завантажується й зберігає свої файли cookie лише за вашої згоди. Змінити вибір можна внизу будь-якої сторінки.
Pages also load Google's advertising script (AdSense). Google receives your IP address and browser details and may use cookies to show and measure ads, including ads based on your visits to this and other sites. This does not depend on your analytics choice.|Sayfalar ayrıca Google'ın reklam kodunu (AdSense) yükler. Google, IP adresinizi ve tarayıcı bilgilerinizi alır. Bu siteye ve başka sitelere yaptığınız ziyaretlere dayalı reklamlar dahil, reklam göstermek ve ölçmek için çerez kullanabilir. Bu, analitik tercihinizden bağımsızdır.|Сторінки також завантажують рекламний скрипт Google (AdSense). Google отримує вашу IP-адресу та відомості про браузер і може використовувати файли cookie, щоб показувати й вимірювати рекламу, зокрема на основі ваших відвідувань цього та інших сайтів. Це не залежить від вашого вибору щодо аналітики.
Some pages load maps and live figures directly from OpenFreeMap, Esri, DeepState, the National Bank of Ukraine and Monobank. These services see your IP address.|Bazı sayfalar haritaları ve canlı verileri doğrudan OpenFreeMap, Esri, DeepState, Ukrayna Ulusal Bankası ve Monobank'tan yükler. Bu hizmetler IP adresinizi görür.|Деякі сторінки завантажують карти та актуальні показники безпосередньо з OpenFreeMap, Esri, DeepState, Національного банку України та Monobank. Ці служби бачать вашу IP-адресу.
Servers and other companies|Sunucular ve diğer şirketler|Сервери та інші компанії
Cloudflare runs the website and the app's servers. It processes your IP address to deliver pages and stop abuse. Server logs can include your IP address and approximate location and are kept for up to 7 days.|Web sitesi ve uygulama sunucuları Cloudflare üzerinde çalışır. Cloudflare, sayfaları iletmek ve kötüye kullanımı önlemek için IP adresinizi işler. Sunucu kayıtları IP adresinizi ve yaklaşık konumunuzu içerebilir ve en fazla 7 gün saklanır.|Сайт і сервери застосунку працюють на Cloudflare. Ця компанія обробляє вашу IP-адресу, щоб доставляти сторінки та запобігати зловживанням. Журнали сервера можуть містити вашу IP-адресу та приблизне місцеперебування й зберігаються до 7 днів.
The companies named here may process data outside your country, including in the United States. Links to original reports open other websites with their own policies.|Burada adı geçen şirketler verileri ABD dahil, ülkeniz dışında işleyebilir. Asıl haberlere giden bağlantılar, kendi politikaları olan başka siteleri açar.|Названі тут компанії можуть обробляти дані за межами вашої країни, зокрема у США. Посилання на першоджерела відкривають інші сайти з власними політиками.
Their privacy policies|Bu şirketlerin gizlilik politikaları|Політики приватності цих компаній
Your rights|Haklarınız|Ваші права
We send notifications and use Google Analytics with your consent, which you can withdraw at any time as described above. We keep server logs and count visits because we have a legitimate interest in running a safe and useful service.|Bildirimleri ve Google Analytics'i onayınızla kullanırız. Onayınızı yukarıda anlatıldığı gibi istediğiniz zaman geri alabilirsiniz. Sunucu kayıtlarını ve ziyaret sayımını, güvenli ve yararlı bir hizmet sunmaya yönelik meşru menfaatimize dayanarak yaparız.|Сповіщення та Google Analytics ми використовуємо за вашою згодою, яку можна будь-коли відкликати, як описано вище. Журнали сервера та підрахунок відвідувань ґрунтуються на нашому законному інтересі: підтримувати безпечний і корисний сервіс.
Depending on where you live, you may have the right to see, correct or delete your data, to object to its use, and to complain to your data protection authority. Write to us to use these rights. We do not know which app entry is yours, so the quickest way to delete it is in the app.|Yaşadığınız yere göre verilerinizi görme, düzeltme, sildirme, kullanılmasına itiraz etme ve veri koruma kurumuna şikâyette bulunma hakkınız olabilir. Bu hakları kullanmak için bize yazın. Uygulama kayıtlarından hangisinin size ait olduğunu bilmediğimiz için silmenin en hızlı yolu uygulamanın kendisidir.|Залежно від місця проживання ви можете мати право переглянути, виправити чи видалити свої дані, заперечити проти їх використання та поскаржитися до органу із захисту даних. Щоб скористатися цими правами, напишіть нам. Ми не знаємо, який запис застосунку належить вам, тому найшвидше видалити його в самому застосунку.
We will update this page and its date when something changes.|Bir şey değiştiğinde bu sayfayı ve tarihini güncelleriz.|Якщо щось зміниться, ми оновимо цю сторінку та її дату.
This site publishes independent reporting and live regional monitoring. It is not an official civil-defense warning service.|Bu site bağımsız haber ve canlı bölgesel izleme yayımlar. Resmî bir sivil savunma uyarı hizmeti değildir.|Сайт публікує незалежні новини й живий регіональний моніторинг. Це не офіційна служба оповіщення цивільного захисту.
During air alerts, follow local sirens and the instructions of Ukrainian authorities. Radar reports are approximate.|Hava alarmında yerel sirenlere ve Ukrayna makamlarının talimatlarına uyun. Radar bildirimleri yaklaşıktır.|Під час повітряної тривоги реагуйте на місцеві сирени й виконуйте вказівки українських органів влади. Повідомлення радара є приблизними.
Homepage loss totals are estimates from Ukraine’s General Staff and have not been independently verified by this newsroom.|Ana sayfadaki kayıp toplamları Ukrayna Genelkurmayı tahminleridir ve bu yayın tarafından bağımsız olarak doğrulanmamıştır.|Підсумки втрат на головній сторінці є оцінками Генштабу ЗСУ і не були незалежно перевірені цією редакцією.
You may share links to our articles. Summaries are not a substitute for the original report linked on each story.|Makale bağlantılarını paylaşabilirsiniz. Özetler, her haberde bağlantısı verilen özgün raporun yerine geçmez.|Посиланнями на статті можна ділитися. Огляди не замінюють оригінал, на який веде посилання в кожному матеріалі.
We correct factual errors we can confirm and show the update time on the article.|Doğruladığımız olgusal hataları düzeltir ve makalede güncelleme saatini gösteririz.|Ми виправляємо фактичні помилки, які можемо підтвердити, і показуємо час оновлення в матеріалі.
© 2026 The Kyiv Frontline. Independent Ukrainian news & live regional monitoring.|© 2026 The Kyiv Frontline. Bağımsız Ukrayna haberciliği ve canlı bölgesel izleme.|© 2026 The Kyiv Frontline. Незалежні українські новини й живий регіональний моніторинг.`.split(
  "\n",
)) {
  const [key, t, u] = line.split("|");
  dictionary[key] = [t, u];
}
