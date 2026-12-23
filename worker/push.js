// Push notifications for the app: outage reminders, schedule changes and emergency outages.
// Phones register with PUT /device. A cron runs every minute.
import { noticeText } from "../app/src/notices.ts";
import { changes, runs } from "../app/src/schedule.ts";
import { clock, dayIn, instant } from "../app/src/time.ts";

const MIN = 60000;
const HOUR = 60 * MIN;
const EXPO = "https://exp.host/--/api/v2/push/";
const LEADS = [15, 30, 60];
/** Outage feeds by country, in the format of the site's data/power.json. */
const COUNTRIES = {
  UA: { feed: "https://thekyivfrontline.com/data/power.json", timeZone: "Europe/Kyiv" },
};
const zoneOf = (area) => COUNTRIES[area.split(":")[0]].timeZone;

// ---- registration ---------------------------------------------------------

export function readDevice(body) {
  const ok =
    /^Expo(nent)?PushToken\[[\w-]{10,60}\]$/.test(body?.token) &&
    ["en", "uk", "tr"].includes(body.lang) &&
    Array.isArray(body.places) &&
    body.places.length <= 30 &&
    new Set(body.places.map((p) => p?.id)).size === body.places.length &&
    body.places.every(
      (p) =>
        Number.isSafeInteger(p?.id) &&
        /^[A-Z]{2}:[a-z-]{2,40}$/.test(p.area) &&
        Object.hasOwn(COUNTRIES, p.area.slice(0, 2)) &&
        /^[\w.]{1,10}$/.test(p.group) &&
        typeof p.name === "string" &&
        p.name.length > 0 &&
        p.name.length <= 80 &&
        (p.lead === null || LEADS.includes(p.lead)) &&
        typeof p.changes === "boolean",
    );
  return ok ? body : null;
}

async function register(req, env) {
  const { success } = await env.LIMIT.limit({ key: req.headers.get("CF-Connecting-IP") || "none" });
  if (!success) return Response.json({ error: "slow down" }, { status: 429 });
  const text = await req.text();
  let device = null;
  try {
    if (text.length <= 8192) device = readDevice(JSON.parse(text));
  } catch {}
  if (!device) return Response.json({ error: "bad request" }, { status: 400 });
  await env.DB.batch([
    env.DB.prepare("DELETE FROM places WHERE token = ?").bind(device.token),
    ...device.places.map((p) =>
      env.DB.prepare(
        "INSERT INTO places (token, id, lang, area, grp, name, lead, changes) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      ).bind(device.token, p.id, device.lang, p.area, p.group, p.name, p.lead, p.changes ? 1 : 0),
    ),
  ]);
  return Response.json({ lastRun: await metaAt(env, "cursor") });
}

const metaAt = async (env, key) =>
  (await env.DB.prepare("SELECT at FROM meta WHERE key = ?").bind(key).first("at")) ?? 0;

// ---- plans ----------------------------------------------------------------

/** The parts of a feed row that matter here, always written the same way so that plans compare as text. */
export function planOf(row, today) {
  if (!["scheduled", "emergency", "normal"].includes(row?.mode) || row.date !== today) return null;
  const groups = {};
  for (const g of Object.keys(row.queues ?? {}).sort()) groups[g] = runs(row, g);
  if (row.mode === "scheduled" && !Object.keys(groups).length) return null;
  return { mode: row.mode, date: row.date, groups };
}

/** What to tell people when `old` is replaced by `next`. A notice without a group is for the whole area. */
export function compare(old, next, emergencyAt, timeZone, now) {
  // The feed loses the emergency flag for a while after midnight.
  if (next.mode === "emergency")
    return old.mode === "emergency" || now - emergencyAt < 3 * HOUR ? [] : [{ notice: "emergency" }];
  if (old.date !== next.date) return [];
  if (old.mode === "emergency") return [{ notice: "over" }];
  // The first schedule of a day is often corrected within minutes.
  if (now - instant(next.date, 0, timeZone) < HOUR) return [];
  const minute = (now - instant(next.date, 0, timeZone)) / MIN;
  const ahead = (list) =>
    JSON.stringify(list.filter((r) => r.to > minute && r.state !== "on").map((r) => [Math.max(r.from, minute), r.to, r.state]));
  const out = [];
  // "normal" can come without any groups. Otherwise a missing group is unknown, not free of outages.
  const listOf = (plan, group) => plan.groups[group] ?? (plan.mode === "normal" ? [] : null);
  for (const group of new Set([...Object.keys(old.groups), ...Object.keys(next.groups)])) {
    const before = listOf(old, group);
    const list = listOf(next, group);
    if (!before || !list || ahead(before) === ahead(list)) continue;
    const off = list.find((r) => r.state === "off" && r.from > minute);
    if (off) out.push({ group, notice: "changed", when: instant(next.date, off.from, timeZone) });
    else if (!list.some((r) => r.state !== "on" && r.to > minute)) out.push({ group, notice: "cleared" });
    else out.push({ group, notice: "updated" });
  }
  return out;
}

const message = (place, notice, when, expires, now) => {
  const timeZone = zoneOf(place.area);
  const hour = Number(clock(now, timeZone).slice(0, 2));
  const asked = notice === "off" || notice === "on";
  return {
    to: place.token,
    title: place.name,
    body: noticeText(place.lang, notice, when && clock(when, timeZone)),
    // Changes make no sound at night. Reminders were asked for at that time.
    ...(asked || (hour >= 7 && hour < 23) ? { sound: "default" } : {}),
    priority: "high",
    channelId: "outages",
    expiration: Math.floor(expires / 1000),
    data: { placeId: place.id },
  };
};

const outbox = (env, messages) => {
  const out = [];
  for (let i = 0; i < messages.length; i += 100)
    out.push(env.DB.prepare("INSERT INTO outbox (body) VALUES (?)").bind(JSON.stringify(messages.slice(i, i + 100))));
  return out;
};

async function updatePlans(env, now) {
  const kept = new Map((await env.DB.prepare("SELECT * FROM plans").all()).results.map((p) => [p.area, p]));
  for (const [country, { feed, timeZone }] of Object.entries(COUNTRIES)) {
    const res = await env.SITE.fetch(feed, { signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`Feed for ${country} answered ${res.status}`);
    const { regions } = await res.json();
    for (const [region, row] of Object.entries(regions)) {
      const area = `${country}:${region}`;
      const next = planOf(row, dayIn(timeZone, now));
      if (!next) continue;
      const text = JSON.stringify(next);
      const plan = kept.get(area);
      if (!plan) {
        await env.DB.prepare("INSERT INTO plans (area, confirmed, emergency_at) VALUES (?, ?, ?)")
          .bind(area, text, next.mode === "emergency" ? now : 0)
          .run();
        continue;
      }
      const stamp = next.mode === "emergency" ? now : plan.emergency_at;
      if (text === plan.confirmed) {
        if (plan.pending || stamp - plan.emergency_at > 30 * MIN)
          await env.DB.prepare("UPDATE plans SET pending = NULL, emergency_at = ? WHERE area = ?").bind(stamp, area).run();
        continue;
      }
      const old = JSON.parse(plan.confirmed);
      // The feed can flip between two sources, so a change within a day has to be seen twice.
      if (old.date === next.date && plan.pending !== text) {
        await env.DB.prepare("UPDATE plans SET pending = ? WHERE area = ?").bind(text, area).run();
        continue;
      }
      const notices = compare(old, next, plan.emergency_at, timeZone, now);
      const messages = [];
      if (notices.length) {
        const { results } = await env.DB.prepare("SELECT * FROM places WHERE area = ? AND changes = 1").bind(area).all();
        for (const place of results) {
          const found = notices.find((n) => !n.group || n.group === place.grp);
          if (!found) continue;
          messages.push(message(place, found.notice, found.when, now + HOUR, now));
        }
      }
      await env.DB.batch([
        env.DB.prepare("UPDATE plans SET confirmed = ?, pending = NULL, emergency_at = ? WHERE area = ?").bind(text, stamp, area),
        ...outbox(env, messages),
      ]);
    }
  }
}

/** Reminders whose moment lies after `from` and no later than `now`. */
export function dueReminders(plan, timeZone, from, now) {
  if (plan.mode !== "scheduled" || plan.date !== dayIn(timeZone, now)) return [];
  const out = [];
  for (const [group, list] of Object.entries(plan.groups))
    for (const { change, minute } of changes(list)) {
      const when = instant(plan.date, minute, timeZone);
      for (const lead of LEADS) {
        const at = when - lead * MIN;
        if (at > from && at <= now) out.push({ group, change, when, lead });
      }
    }
  return out;
}

async function queueReminders(env, now) {
  // After a gap, only the last ten minutes are caught up.
  const from = Math.max(await metaAt(env, "cursor"), now - 10 * MIN);
  const { results } = await env.DB.prepare("SELECT area, confirmed FROM plans").all();
  const due = results.flatMap(({ area, confirmed }) =>
    dueReminders(JSON.parse(confirmed), zoneOf(area), from, now).map((r) => ({ ...r, area })),
  );
  const messages = [];
  for (let i = 0; i < due.length; i += 50) {
    const part = due.slice(i, i + 50);
    const found = await env.DB.batch(
      part.map((r) =>
        env.DB.prepare("SELECT * FROM places WHERE area = ? AND grp = ? AND lead = ?").bind(r.area, r.group, r.lead),
      ),
    );
    found.forEach(({ results: places }, k) => {
      const { change, when } = part[k];
      for (const place of places) messages.push(message(place, change, when, when, now));
    });
  }
  // One transaction: a reminder is either still due or in the outbox, never both.
  await env.DB.batch([
    env.DB.prepare("INSERT INTO meta (key, at) VALUES ('cursor', ?) ON CONFLICT (key) DO UPDATE SET at = excluded.at").bind(now),
    ...outbox(env, messages),
  ]);
}

// ---- delivery -------------------------------------------------------------

const expo = (env, path, body) =>
  fetch(EXPO + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(env.EXPO_ACCESS_TOKEN ? { Authorization: "Bearer " + env.EXPO_ACCESS_TOKEN } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

const forget = (env, token) => env.DB.prepare("DELETE FROM places WHERE token = ?").bind(token);
const gone = (x) => x?.status === "error" && x.details?.error === "DeviceNotRegistered";

async function deliver(env, now) {
  const { results } = await env.DB.prepare("SELECT * FROM outbox ORDER BY id LIMIT 20").all();
  for (const { id, body } of results) {
    const done = env.DB.prepare("DELETE FROM outbox WHERE id = ?").bind(id);
    const messages = JSON.parse(body).filter((m) => m.expiration * 1000 > now);
    if (!messages.length) {
      await done.run();
      continue;
    }
    const res = await expo(env, "send", messages);
    // The row stays, and the next run tries again until the messages expire.
    if (res.status === 429 || res.status >= 500) throw new Error("Expo answered " + res.status);
    const answer = await res.json();
    if (!res.ok) {
      const error = answer.errors?.[0];
      const projects = Object.values(error?.details ?? {}).filter(Array.isArray);
      if (error?.code === "PUSH_TOO_MANY_EXPERIENCE_IDS" && projects.length > 1) {
        // Someone registered a token of another app. Send each app's messages on their own.
        const parts = projects.map((tokens) => messages.filter((m) => tokens.includes(m.to)));
        await env.DB.batch([done, ...parts.flatMap((p) => outbox(env, p))]);
        continue;
      }
      console.error("Expo refused a batch", res.status, error?.code);
      await done.run();
      continue;
    }
    const tickets = {};
    const again = [];
    const dead = new Set();
    answer.data.forEach((ticket, i) => {
      if (ticket.status === "ok") tickets[ticket.id] = messages[i].to;
      else if (gone(ticket)) dead.add(messages[i].to);
      else if (ticket.details?.error === "MessageRateExceeded") again.push(messages[i]);
      else console.error("Expo refused a message", ticket.details?.error);
    });
    await env.DB.batch([
      done,
      ...outbox(env, again),
      ...[...dead].map((token) => forget(env, token)),
      ...(Object.keys(tickets).length
        ? [env.DB.prepare("INSERT INTO receipts (body, due) VALUES (?, ?)").bind(JSON.stringify(tickets), now + 20 * MIN)]
        : []),
    ]);
  }
}

/** Apple and Google report uninstalled apps only in the receipts. */
async function readReceipts(env, now) {
  const { results } = await env.DB.prepare("SELECT * FROM receipts WHERE due <= ? ORDER BY id LIMIT 20").bind(now).all();
  for (const { id, body } of results) {
    const tickets = JSON.parse(body);
    const res = await expo(env, "getReceipts", { ids: Object.keys(tickets) });
    if (!res.ok) throw new Error("Expo receipts answered " + res.status);
    const { data } = await res.json();
    const dead = new Set();
    for (const [ticket, receipt] of Object.entries(data ?? {})) {
      if (gone(receipt)) dead.add(tickets[ticket]);
      else if (receipt.status === "error") console.error("Push not delivered", receipt.details?.error);
    }
    await env.DB.batch([
      env.DB.prepare("DELETE FROM receipts WHERE id = ?").bind(id),
      ...[...dead].map((token) => forget(env, token)),
    ]);
  }
}

export async function tick(env, now) {
  // A slow run must not overlap the next one.
  const lease = await env.DB.prepare(
    "INSERT INTO meta (key, at) VALUES ('lease', ?1) ON CONFLICT (key) DO UPDATE SET at = excluded.at WHERE meta.at < ?1 - 300000",
  )
    .bind(now)
    .run();
  if (!lease.meta.changes) return;
  const poll = Math.floor(now / MIN) % 5 === 0;
  const errors = [];
  const step = (job) => job.catch((e) => errors.push(e));
  if (poll) await step(updatePlans(env, now));
  await step(queueReminders(env, now));
  await step(deliver(env, now));
  if (poll) await step(readReceipts(env, now));
  await env.DB.prepare("UPDATE meta SET at = 0 WHERE key = 'lease'").run();
  if (errors.length) throw new Error(errors.map((e) => e.message).join("; "));
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (pathname === "/device" && req.method === "PUT") return register(req, env);
    if (pathname === "/health" && req.method === "GET") {
      const lastRun = await metaAt(env, "cursor");
      const ok = Date.now() - lastRun < 5 * MIN;
      return Response.json({ ok, lastRun }, { status: ok ? 200 : 503 });
    }
    return Response.json({ error: "not found" }, { status: 404 });
  },
  scheduled: (_event, env) => tick(env, Date.now()),
};
