const UA = {
  "user-agent":
    "Mozilla/5.0 (compatible; KyivFrontline/1.0; +https://thekyivfrontline.com)",
  accept: "application/json,text/html;q=0.9,*/*;q=0.8",
};

const LOSS_KEYS = {
  Personnel: "personnel_units",
  Tanks: "tanks",
  Artillery: "artillery_systems",
  Armored: "armoured_fighting_vehicles",
  Aircraft: "planes",
  Helicopters: "helicopters",
  Ships: "warships_cutters",
  Drones: "uav_systems",
};

function num(v) {
  const n = Number(String(v || "").replace(",", ".").replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

async function get(url, as = "json") {
  const r = await fetch(url, {
    headers: UA,
    signal: AbortSignal.timeout(12000),
  });
  if (!r.ok) throw Error(url + " " + r.status);
  return as === "json" ? r.json() : r.text();
}

export async function fetchLosses(prev) {
  const body = await get("https://russianwarship.rip/api/v2/statistics/latest");
  const data = body.data || body;
  const date = data.date;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error("Bad losses date");
  if (prev?.date && date < prev.date) return prev;
  const totals = {},
    deltas = {};
  for (const [k, field] of Object.entries(LOSS_KEYS)) {
    const t = data.stats?.[field],
      d = data.increase?.[field];
    if (!Number.isSafeInteger(t) || t < 1) throw Error("Invalid losses " + k);
    if (prev?.totals?.[k] && t < prev.totals[k]) return prev;
    totals[k] = t;
    deltas[k] = Number.isSafeInteger(d) && d >= 0 ? d : 0;
  }
  const resource = String(data.resource || "");
  const sourceUrl =
    /^https:\/\/(www\.)?(facebook\.com|mod\.gov\.ua)\//.test(resource)
      ? resource
      : prev?.sourceUrl || "https://mod.gov.ua/";
  return { date, sourceUrl, totals, deltas };
}

export async function fetchPulse(prev) {
  const now = new Date().toISOString();
  const rows = await get(
    "https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json",
  );
  const rate = (cc) => num(rows.find((x) => x.cc === cc)?.rate);
  const usd = rate("USD"),
    eur = rate("EUR");
  if (!(usd > 0 && eur > 0)) throw Error("NBU rates missing");
  const nbu = { usd, eur, updated_at: now };
  let privatbank = prev?.fx?.privatbank || {
    usd_buy: usd - 0.3,
    usd_sell: usd + 0.3,
    eur_buy: eur - 0.3,
    eur_sell: eur + 0.3,
    updated_at: now,
  };
  try {
    const cash = await get("https://api.privatbank.ua/p24api/pubinfo?json&exchange&coursid=5");
    const pair = (ccy) => cash.find((x) => x.ccy === ccy && x.base_ccy === "UAH");
    const usdP = pair("USD"),
      eurP = pair("EUR");
    if (usdP && eurP)
      privatbank = {
        usd_buy: num(usdP.buy),
        usd_sell: num(usdP.sale),
        eur_buy: num(eurP.buy),
        eur_sell: num(eurP.sale),
        updated_at: now,
      };
  } catch {}
  const html = await get("https://index.minfin.com.ua/ua/markets/fuel/", "text");
  const date = html.match(/(\d\d)\.(\d\d)\.(\d{4})/);
  const price = (label) => {
    const re = new RegExp(
      label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") +
        "[\\s\\S]{0,240}?(\\d+[.,]\\d+)",
      "i",
    );
    return num(html.match(re)?.[1]);
  };
  const fuel_avg_uah = {
    a95_plus: price("А-95 преміум") || price("A-95 преміум"),
    a95: price("Бензин А-95") || price("А-95"),
    diesel: price("Дизельне") || price("Дизель"),
    lpg: price("Газ авто") || price("Газ"),
    updated_at: date
      ? date[3] + "-" + date[2] + "-" + date[1] + "T00:00:00Z"
      : now,
  };
  if (!(fuel_avg_uah.a95 > 0 && fuel_avg_uah.diesel > 0))
    throw Error("Fuel prices missing");
  const regions = { ...(prev?.regions || {}) };
  for (const key of Object.keys(regions)) {
    regions[key] = {
      ...regions[key],
      fuel_local_uah: {
        ...(regions[key].fuel_local_uah || fuel_avg_uah),
        updated_at: fuel_avg_uah.updated_at,
      },
    };
  }
  return {
    updated_at: now,
    fx: { nbu, privatbank },
    fuel_avg_uah,
    regions,
  };
}

export async function readWidget(db, id) {
  const row = await db
    .prepare("SELECT data FROM widgets WHERE id=?")
    .bind(id)
    .first();
  if (!row?.data) return null;
  try {
    return JSON.parse(row.data);
  } catch {
    return null;
  }
}

export async function writeWidget(db, id, data) {
  await db
    .prepare(
      "INSERT OR REPLACE INTO widgets(id,data,updated) VALUES (?,?,?)",
    )
    .bind(id, JSON.stringify(data), Date.now())
    .run();
}

export async function refreshWidgets(db, fallbackPulse) {
  const out = { losses: null, pulse: null, errors: [] };
  try {
    const prev = (await readWidget(db, "losses")) || null;
    out.losses = await fetchLosses(prev);
    await writeWidget(db, "losses", out.losses);
  } catch (e) {
    out.errors.push("losses: " + (e.message || e.name));
  }
  try {
    const prev = (await readWidget(db, "ukraine-pulse")) || fallbackPulse || null;
    out.pulse = await fetchPulse(prev);
    await writeWidget(db, "ukraine-pulse", out.pulse);
  } catch (e) {
    out.errors.push("pulse: " + (e.message || e.name));
  }
  return out;
}
