// Corrects /data/power.json from the open dataset uapowerguardkit/outage-data-ua (MIT),
// which reads the operators' own schedule pages. Groups still missing after that are
// filled from Svitlo.live, but only when it agrees with every group we already have.
// Anything unexpected leaves the region as the feed published it.
const DATASET =
  "https://raw.githubusercontent.com/uapowerguardkit/outage-data-ua/main/data/";
// Mykolaiv is left out: its dataset file shifts the hours published by the operator.
export const DATASET_REGIONS = {
  kyiv: "kyiv",
  "kyiv-oblast": "kyiv-region",
  dnipro: "dnipro",
  "cherkasy-oblast": "cherkasy",
  "chernihiv-oblast": "chernihiv",
  "chernivtsi-oblast": "chernivtsi",
  "ivano-frankivsk-oblast": "ivano-frankivsk",
  "kharkiv-oblast": "kharkiv",
  "khmelnytskyi-oblast": "khmelnytskyi",
  "kirovohrad-oblast": "kirovohrad",
  "lviv-oblast": "lviv",
  "odesa-oblast": "odesa",
  "poltava-oblast": "poltava",
  "rivne-oblast": "rivne",
  "sumy-oblast": "sumy",
  "ternopil-oblast": "ternopil",
  "volyn-oblast": "volyn",
  "zakarpattia-oblast": "zakarpattia",
  "zaporizhzhia-oblast": "zaporizhzhia",
  "zhytomyr-oblast": "zhytomyr",
};
const SVITLO_REGIONS = {
  "khmelnytskyi-oblast": "hmelnitska-oblast",
  "rivne-oblast": "rivnenska-oblast",
  "ivano-frankivsk-oblast": "ivano-frankivska-oblast",
  "ternopil-oblast": "ternopilska-oblast",
  "lviv-oblast": "lvivska-oblast",
  "volyn-oblast": "volinska-oblast",
  "zakarpattia-oblast": "zakarpatska-oblast",
};
const GROUPS = [1, 2, 3, 4, 5, 6].flatMap((n) => [n + ".1", n + ".2"]);
const HALVES = {
  yes: ["on", "on"],
  no: ["off", "off"],
  first: ["off", "on"],
  second: ["on", "off"],
  maybe: ["possible", "possible"],
  mfirst: ["possible", "on"],
  msecond: ["on", "possible"],
};
const CELLS = {
  on: ["on", "on"],
  off: ["off", "off"],
  f4: ["off", "on"],
  f5: ["on", "off"],
  temp: ["possible", "possible"],
};
const clock = (m) =>
  String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const day = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Kyiv" });
export const kyivDate = (ms) => day.format(ms);

function slots(hours) {
  if (hours.length !== 24 || hours.some((pair) => !pair)) return null;
  return hours.flat().map((state, i) => ({
    start: clock(i * 30),
    end: clock(i * 30 + 30),
    state,
  }));
}

export function parseDataset(file, today) {
  if (file?.lastUpdateStatus?.ok !== true) return null;
  const stamp = Date.parse(file.lastUpdated);
  const key = Object.keys(file.fact?.data || {}).find(
    (k) => kyivDate(Number(k) * 1000) === today,
  );
  if (!key || !Number.isFinite(stamp)) return null;
  const queues = {};
  for (const [group, hours] of Object.entries(file.fact.data[key])) {
    const id = group.replace(/^GPV/, "");
    // Chernivtsi numbers its groups 1-12; the site shows them as 1.1-6.2.
    const name = /^\d+$/.test(id)
      ? Math.ceil(id / 2) + (id % 2 ? ".1" : ".2")
      : id;
    if (!/^\d{1,2}\.[12]$/.test(name)) return null;
    const row = slots(
      Array.from({ length: 24 }, (_, h) => HALVES[hours?.[h + 1]]),
    );
    if (!row) return null;
    queues[name] = row;
  }
  if (Object.keys(queues).length < 12) return null;
  return { queues, updated_at: new Date(stamp).toISOString() };
}

export function parseSvitlo(html, today) {
  const date = today.split("-").reverse().join(".");
  const queues = {};
  for (const [, table] of html.matchAll(
    /<table class="graph">([\s\S]*?)<\/table>/g,
  )) {
    const cells = [...table.matchAll(/<td(?:\s+class="([^"]*)")?[^>]*>([\s\S]*?)<\/td>/g)];
    if (cells.length !== 50 || cells[0][2].trim() !== date) continue;
    const id = cells[25][2].trim().match(/^Черга (\d\.[12])$/)?.[1];
    const row = id && slots(cells.slice(26).map((c) => CELLS[c[1]?.trim()]));
    if (row) queues[id] = row;
  }
  return GROUPS.every((g) => queues[g]) ? queues : null;
}

const same = (a, b) =>
  a.length === b.length && a.every((slot, i) => slot.state === b[i].state);

export function fillGroups(row, queues) {
  if (!Object.entries(row.queues).every(([g, list]) => queues[g] && same(list, queues[g])))
    return row;
  return {
    ...row,
    operator: row.operator + " · other groups via Svitlo.live",
    queues,
  };
}

const modeOf = (queues) =>
  Object.values(queues).some((list) => list.some((s) => s.state !== "on"))
    ? "scheduled"
    : "normal";

export function correctRow(row, found, file, today) {
  return {
    operator: "Regional operator schedule (open dataset outage-data-ua)",
    // An emergency call from the operator outranks any published schedule.
    mode: row?.mode === "emergency" && row.date === today ? "emergency" : modeOf(found.queues),
    date: today,
    queues: found.queues,
    source_url:
      "https://github.com/uapowerguardkit/outage-data-ua/blob/main/data/" + file + ".json",
    updated_at: found.updated_at,
  };
}

const get = (url, ttl) =>
  fetch(url, {
    signal: AbortSignal.timeout(6000),
    headers: { "User-Agent": "KyivFrontlineBot/1.0 (+https://thekyivfrontline.com)" },
    cf: { cacheTtl: ttl, cacheEverything: true },
  }).then((r) => (r.ok ? r.text() : Promise.reject(Error("HTTP " + r.status))));

export async function correctPower(power, now = Date.now()) {
  if (!power?.regions) return power;
  const today = kyivDate(now);
  const regions = { ...power.regions };
  await Promise.all(
    Object.entries(DATASET_REGIONS).map(async ([slug, file]) => {
      try {
        const found = parseDataset(JSON.parse(await get(DATASET + file + ".json", 300)), today);
        if (found) regions[slug] = correctRow(regions[slug], found, file, today);
      } catch {}
    }),
  );
  await Promise.all(
    Object.entries(SVITLO_REGIONS).map(async ([slug, page]) => {
      const row = regions[slug];
      if (row?.date !== today || GROUPS.every((g) => row.queues?.[g])) return;
      try {
        const queues = parseSvitlo(await get("https://svitlo.live/" + page, 900), today);
        if (queues) regions[slug] = fillGroups(row, queues);
      } catch {}
    }),
  );
  return { ...power, regions };
}
