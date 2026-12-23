import type { HazardKind, Lang, Level } from "./types";

const T = {
  today: ["Today", "Сьогодні", "Bugün"],
  live: ["Live", "Наживо", "Canlı"],
  myPlaces: ["My places", "Мої місця", "Yerlerim"],
  settings: ["Settings", "Налаштування", "Ayarlar"],
  back: ["Back", "Назад", "Geri"],
  followTitle: ["Follow a place", "Стежте за містом", "Bir yeri takip et"],
  followText: [
    "Choose any city in the world to see alerts near it. In Ukraine you also get power outage times.",
    "Оберіть будь-яке місто світу, щоб бачити сповіщення поруч. Для України є ще й графіки відключень.",
    "Dünyadaki herhangi bir şehri seçip yakınındaki uyarıları gör. Ukrayna'da kesinti saatleri de var.",
  ],
  addPlace: ["Add a place", "Додати місто", "Yer ekle"],
  justNews: ["Just the news", "Лише новини", "Sadece haberler"],
  searchCity: ["Search for a city", "Пошук міста", "Şehir ara"],
  noMatch: ["No city found", "Місто не знайдено", "Şehir bulunamadı"],
  noPlaces: ["You are not following any places yet.", "Ви ще не стежите за жодним містом.", "Henüz takip ettiğin bir yer yok."],
  remove: ["Stop following", "Не стежити", "Takibi bırak"],
  all: ["All", "Усі", "Tümü"],
  newsFail: ["The news could not be loaded.", "Не вдалося завантажити новини.", "Haberler yüklenemedi."],
  offline: ["Showing the last saved news.", "Показано останні збережені новини.", "Son kaydedilen haberler gösteriliyor."],
  retry: ["Try again", "Спробувати ще", "Tekrar dene"],
  loading: ["Loading…", "Завантаження…", "Yükleniyor…"],
  englishOnly: ["", "Цей матеріал доступний лише англійською.", "Bu haber şimdilik yalnızca İngilizce."],
  readSource: ["Read at the source", "Читати в джерелі", "Kaynağında oku"],
  save: ["Save", "Зберегти", "Kaydet"],
  saved: ["Saved", "Збережено", "Kaydedildi"],
  savedStories: ["Saved stories", "Збережені матеріали", "Kaydedilen haberler"],
  noSaved: ["Nothing saved yet.", "Ще нічого не збережено.", "Henüz kaydedilen haber yok."],
  share: ["Share", "Поділитися", "Paylaş"],
  notFound: ["This story is no longer available.", "Цей матеріал більше недоступний.", "Bu haber artık yok."],
  world: ["World", "Світ", "Dünya"],
  worldEnglish: ["", "Світові новини доступні лише англійською.", "Dünya haberleri şimdilik yalnızca İngilizce."],
  worldOld: ["World news has not updated since", "Світові новини не оновлювалися з", "Dünya haberlerinin son güncellemesi:"],
  longReads: ["Long reads", "Докладніше", "Uzun okumalar"],
  worldCredit: [
    "Events: Wikipedia contributors, CC BY-SA 4.0, links and formatting removed. Articles: Global Voices, CC BY 3.0.",
    "Події: автори Вікіпедії, CC BY-SA 4.0, посилання та форматування вилучено. Статті: Global Voices, CC BY 3.0.",
    "Olaylar: Vikipedi katkıcıları, CC BY-SA 4.0, bağlantılar ve biçim kaldırıldı. Yazılar: Global Voices, CC BY 3.0.",
  ],
  ukraine: ["Ukraine", "Україна", "Ukrayna"],
  airRaid: ["Air raid alert", "Повітряна тривога", "Hava saldırısı alarmı"],
  airClear: ["No air raid alert reported", "Тривоги не оголошено", "Bildirilen hava alarmı yok"],
  airUnknown: ["Alert status unavailable", "Стан тривоги невідомий", "Alarm durumu alınamıyor"],
  sirens: [
    "This app can be late or wrong. Always follow local sirens and official instructions.",
    "Дані можуть запізнюватися або бути неточними. Завжди зважайте на сирени та офіційні вказівки.",
    "Bu bilgiler geç gelebilir veya yanlış olabilir. Her zaman yerel sirenlere ve resmî talimatlara uy.",
  ],
  reports: ["Approximate threat reports", "Приблизні повідомлення про загрози", "Yaklaşık tehdit bildirimleri"],
  noReports: ["No current reports.", "Наразі повідомлень немає.", "Şu an bildirim yok."],
  reportsFail: ["Threat reports are unavailable.", "Повідомлення про загрози недоступні.", "Tehdit bildirimleri alınamıyor."],
  activeIn: ["Alerts now", "Тривога зараз", "Şu an alarm olan yerler"],
  noAlerts: ["No regions report an alert.", "Жодна область не повідомляє про тривогу.", "Alarm bildiren bölge yok."],
  hazards: ["Earthquakes and disasters", "Землетруси та стихійні лиха", "Depremler ve afetler"],
  hazardsNear: ["Hazards nearby", "Небезпеки поруч", "Yakındaki tehlikeler"],
  noneNear: ["Nothing reported nearby.", "Поруч нічого не повідомляється.", "Yakında bildirilen bir şey yok."],
  hazardsFail: ["Hazard reports are unavailable.", "Дані про небезпеки недоступні.", "Tehlike bilgileri alınamıyor."],
  power: ["Power", "Світло", "Elektrik"],
  chooseGroup: ["Choose your outage group", "Оберіть свою групу", "Kesinti grubunu seç"],
  chooseGroupHint: [
    "It is on your bill or your power company's website.",
    "Її вказано в рахунку або на сайті вашого обленерго.",
    "Faturanda veya elektrik şirketinin sitesinde yazar.",
  ],
  group: ["Group", "Група", "Grup"],
  change: ["Change", "Змінити", "Değiştir"],
  on: ["Power on", "Світло є", "Elektrik var"],
  off: ["Outage", "Світла немає", "Kesinti"],
  possible: ["Possible outage", "Можливе відключення", "Olası kesinti"],
  planned: ["According to the plan", "За графіком", "Takvime göre"],
  until: ["until", "до", "bitiş"],
  nextOutage: ["Next outage", "Наступне відключення", "Sonraki kesinti"],
  noMore: ["No more outages in this plan", "Більше відключень у графіку немає", "Bu takvimde başka kesinti yok"],
  untilMidnight: ["Past midnight is not published yet", "Після півночі ще не опубліковано", "Gece yarısından sonrası henüz yayımlanmadı"],
  emergency: [
    "Emergency outages are in effect. The planned schedule does not apply and reminders are paused.",
    "Діють аварійні відключення. Плановий графік не діє, нагадування призупинено.",
    "Acil kesintiler uygulanıyor. Planlı takvim geçerli değil, hatırlatmalar durduruldu.",
  ],
  normal: ["The operator reports no scheduled outages.", "Оператор не повідомляє про планові відключення.", "Operatör planlı kesinti bildirmiyor."],
  missing: ["No schedule is published. This does not mean the power is on.", "Графік не опубліковано. Це не означає, що світло є.", "Yayımlanmış takvim yok. Bu, elektrik olduğu anlamına gelmez."],
  outdated: ["Today's schedule is not published yet.", "Графік на сьогодні ще не опубліковано.", "Bugünün takvimi henüz yayımlanmadı."],
  powerFail: ["The schedule could not be loaded.", "Не вдалося завантажити графік.", "Takvim yüklenemedi."],
  powerOld: ["Could not refresh. This is the last saved schedule.", "Не вдалося оновити. Це останній збережений графік.", "Yenilenemedi. Bu, son kaydedilen takvim."],
  noPower: [
    "Outage schedules are not available for this country yet.",
    "Для цієї країни графіків відключень поки немає.",
    "Bu ülke için henüz kesinti takvimi yok.",
  ],
  remind: ["Remind me", "Нагадати", "Hatırlat"],
  remindHint: [
    "Reminders follow the last schedule this app loaded. Open the app each day to load the new one.",
    "Нагадування спираються на останній завантажений графік. Відкривайте застосунок щодня, щоб оновити його.",
    "Hatırlatmalar uygulamanın yüklediği son takvime göredir. Yenisini almak için uygulamayı her gün aç.",
  ],
  never: ["Off", "Вимк.", "Kapalı"],
  minutes: ["min", "хв", "dk"],
  hours: ["h", "год", "sa"],
  denied: [
    "Notifications are turned off for this app. Allow them in your phone's settings.",
    "Сповіщення для застосунку вимкнено. Дозвольте їх у налаштуваннях телефону.",
    "Bu uygulama için bildirimler kapalı. Telefon ayarlarından izin ver.",
  ],
  openSettings: ["Open settings", "Відкрити налаштування", "Ayarları aç"],
  localTime: ["Local time there", "Місцевий час", "Oranın yerel saati"],
  source: ["Source", "Джерело", "Kaynak"],
  updated: ["Updated", "Оновлено", "Güncelleme"],
  newsAbout: ["In the news", "У новинах", "Haberlerde"],
  language: ["Language", "Мова", "Dil"],
  about: ["About", "Про застосунок", "Hakkında"],
  privacy: ["Privacy policy", "Політика приватності", "Gizlilik politikası"],
  contact: ["Contact us", "Написати нам", "Bize yaz"],
  sources: [
    "Sources: The Kyiv Frontline, Wikipedia, Global Voices, regional power operators, uBilling, USGS, GDACS and the US National Weather Service. City data from GeoNames (CC BY 4.0). Map outlines from OCHA (CC BY-IGO) and Natural Earth.",
    "Джерела: The Kyiv Frontline, Вікіпедія, Global Voices, обленерго, uBilling, USGS, GDACS та Національна метеослужба США. Дані про міста: GeoNames (CC BY 4.0). Контури карт: OCHA (CC BY-IGO) та Natural Earth.",
    "Kaynaklar: The Kyiv Frontline, Vikipedi, Global Voices, bölgesel elektrik şirketleri, uBilling, USGS, GDACS ve ABD Ulusal Hava Servisi. Şehir verisi: GeoNames (CC BY 4.0). Harita çizimleri: OCHA (CC BY-IGO) ve Natural Earth.",
  ],
  pushHint: [
    "Our server sends reminders from the newest schedule, even when the app is closed.",
    "Наш сервер надсилає нагадування за найновішим графіком, навіть коли застосунок закрито.",
    "Hatırlatmaları sunucumuz en güncel takvime göre gönderir, uygulama kapalıyken bile.",
  ],
  tellChanges: [
    "Schedule changes and emergency outages",
    "Зміни графіка та аварійні відключення",
    "Takvim değişiklikleri ve acil kesintiler",
  ],
  yes: ["On", "Увімк.", "Açık"],
} satisfies Record<string, [string, string, string]>;

export type Key = keyof typeof T;
const column = (lang: Lang) => (lang === "uk" ? 1 : lang === "tr" ? 2 : 0);
export const translate = (lang: Lang, key: Key): string => T[key][column(lang)];

export const LANGS: [Lang, string][] = [
  ["en", "English"],
  ["uk", "Українська"],
  ["tr", "Türkçe"],
];

const KIND: Record<HazardKind, [string, string, string]> = {
  earthquake: ["Earthquake", "Землетрус", "Deprem"],
  cyclone: ["Cyclone", "Циклон", "Siklon"],
  flood: ["Flood", "Повінь", "Sel"],
  volcano: ["Volcano", "Вулкан", "Yanardağ"],
  wildfire: ["Wildfire", "Пожежа", "Orman yangını"],
  drought: ["Drought", "Посуха", "Kuraklık"],
  weather: ["Weather", "Погода", "Hava durumu"],
};
export const kindName = (lang: Lang, kind: HazardKind) => KIND[kind][column(lang)];

const LEVEL: Record<Level, [string, string, string]> = {
  red: ["Severe", "Дуже небезпечно", "Çok ciddi"],
  orange: ["Serious", "Небезпечно", "Ciddi"],
  yellow: ["Minor", "Помірно", "Düşük"],
};
export const levelName = (lang: Lang, level: Level) => LEVEL[level][column(lang)];

const DESK: Record<string, [string, string]> = {
  "War in Ukraine": ["Війна в Україні", "Ukrayna'da savaş"],
  Diplomacy: ["Дипломатія", "Diplomasi"],
  Economy: ["Економіка", "Ekonomi"],
  Defense: ["Оборона", "Savunma"],
  Culture: ["Культура", "Kültür"],
  Kyiv: ["Київ", "Kıyiv"],
  Energy: ["Енергетика", "Enerji"],
  Technology: ["Технології", "Teknoloji"],
  Sport: ["Спорт", "Spor"],
  Sports: ["Спорт", "Spor"],
  "Armed conflicts and attacks": ["Збройні конфлікти й напади", "Çatışmalar ve saldırılar"],
  "Arts and culture": ["Мистецтво й культура", "Sanat ve kültür"],
  "Business and economy": ["Бізнес та економіка", "İş dünyası ve ekonomi"],
  "Disasters and accidents": ["Катастрофи й аварії", "Afetler ve kazalar"],
  "Health and environment": ["Здоров'я та довкілля", "Sağlık ve çevre"],
  "International relations": ["Міжнародні відносини", "Uluslararası ilişkiler"],
  "Law and crime": ["Право та злочинність", "Hukuk ve suç"],
  "Politics and elections": ["Політика та вибори", "Siyaset ve seçimler"],
  "Science and technology": ["Наука й технології", "Bilim ve teknoloji"],
};
export const deskName = (lang: Lang, desk: string) =>
  lang === "en" ? desk : (DESK[desk]?.[column(lang) - 1] ?? desk);

export function duration(lang: Lang, ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return [h && `${h} ${translate(lang, "hours")}`, (m || !h) && `${m} ${translate(lang, "minutes")}`]
    .filter(Boolean)
    .join(" ");
}

const LOCALE: Record<Lang, string> = { en: "en-GB", uk: "uk-UA", tr: "tr-TR" };
export const dateTime = (lang: Lang, at: number | string) =>
  new Intl.DateTimeFormat(LOCALE[lang], {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(at));

/** A calendar day such as 2026-12-23. */
export const dayName = (lang: Lang, date: string) =>
  new Intl.DateTimeFormat(LOCALE[lang], { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(
    new Date(date + "T00:00:00Z"),
  );
