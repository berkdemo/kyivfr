import assert from "node:assert/strict";
import fs from "node:fs";
import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import worker, { compare, readDevice, tick } from "../worker/push.js";

const MIN = 60000;
const at = (time, day = 23) => Date.parse(`2026-12-${day}T${time}:00+02:00`);
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** Outages as [from, to] hours. */
const slots = (...off) =>
  Array.from({ length: 48 }, (_, i) => ({
    start: hhmm(i * 30),
    end: hhmm(i * 30 + 30),
    state: off.some(([a, b]) => i / 2 >= a && i / 2 < b) ? "off" : "on",
  }));
const row = (queues, extra = {}) => ({ mode: "scheduled", date: "2026-12-23", queues, ...extra });

function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(fs.readFileSync(new URL("../worker/push-schema.sql", import.meta.url), "utf8"));
  const prepare = (sql, args = []) => ({
    bind: (...a) => prepare(sql, a),
    first: async (col) => db.prepare(sql).get(...args)?.[col] ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...args).changes) } }),
    now: () => ({ results: db.prepare(sql).all(...args) }),
  });
  return {
    prepare,
    raw: db,
    batch: async (list) => {
      db.exec("BEGIN");
      try {
        const out = list.map((s) => s.now());
        db.exec("COMMIT");
        return out;
      } catch (e) {
        db.exec("ROLLBACK");
        throw e;
      }
    },
  };
}

const token = (n) => `ExponentPushToken[${String(n).repeat(22)}]`;
const place = (extra) => ({ id: 1, area: "UA:odesa-oblast", group: "1.1", name: "Odesa", lead: 30, changes: true, ...extra });

function setup() {
  const world = { row: row({ 1.1: slots([14, 18]), 1.2: slots([20, 22]) }), sent: [], status: 200, dead: [], receipts: {} };
  const env = {
    DB: d1(),
    LIMIT: { limit: async () => ({ success: true }) },
    SITE: { fetch: async () => Response.json({ regions: { "odesa-oblast": world.row } }) },
  };
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    if (url.endsWith("getReceipts")) return Response.json({ data: world.receipts });
    if (world.status !== 200) return new Response("", { status: world.status });
    world.sent.push(...body);
    return Response.json({
      data: body.map((m, i) =>
        world.dead.includes(m.to)
          ? { status: "error", details: { error: "DeviceNotRegistered" } }
          : { status: "ok", id: `t${i}` },
      ),
    });
  };
  const put = (body) =>
    worker.fetch(new Request("https://push/device", { method: "PUT", body: JSON.stringify(body) }), env);
  const run = async (from, to = from) => {
    for (let t = from; t <= to; t += MIN) await tick(env, t);
    return world.sent.splice(0).map((m) => [m.to, m.body]);
  };
  const count = (table) => env.DB.raw.prepare(`SELECT count(*) n FROM ${table}`).get().n;
  return { world, env, put, run, count };
}

test("registration is checked, replaced and removed", async () => {
  const { put, count } = setup();
  assert.equal((await put({ token: token("a"), lang: "en", places: [place(), place({ id: 2 })] })).status, 200);
  assert.equal(count("places"), 2);
  await put({ token: token("a"), lang: "en", places: [place()] });
  assert.equal(count("places"), 1);
  await put({ token: token("a"), lang: "en", places: [] });
  assert.equal(count("places"), 0);
  const good = { token: token("a"), lang: "en", places: [place()] };
  assert.ok(readDevice(good));
  for (const bad of [
    null,
    { ...good, token: "x" },
    { ...good, lang: "de" },
    { ...good, places: [place({ lead: 7 })] },
    { ...good, places: [place({ area: "XX:a-b" })] },
    { ...good, places: [place(), place()] },
    { ...good, places: Array.from({ length: 31 }, (_, id) => place({ id })) },
  ])
    assert.equal(readDevice(bad), null);
  assert.equal((await put({ token: "x" })).status, 400);
});

test("reminders reach the right phones once, in their language", async () => {
  const { put, run } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await put({ token: token("b"), lang: "tr", places: [place({ lead: 60 })] });
  await put({ token: token("c"), lang: "en", places: [place({ group: "1.2" })] });
  await put({ token: token("d"), lang: "en", places: [place({ lead: null })] });
  assert.deepEqual(await run(at("12:50"), at("13:40")), [
    [token("b"), "Planlı kesinti: 14:00"],
    [token("a"), "Outage planned at 14:00"],
  ]);
  assert.deepEqual(await run(at("17:20"), at("17:40")), [[token("a"), "Power due back at 18:00"]]);
});

test("a failed delivery is retried, but not after the outage began", async () => {
  const { put, run, world, count, env } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await run(at("13:20"), at("13:29"));
  world.status = 503;
  await assert.rejects(tick(env, at("13:30")), /503/);
  assert.equal(count("outbox"), 1);
  world.status = 200;
  assert.equal((await run(at("13:31"))).length, 1);
  assert.equal(count("outbox"), 0);
  world.status = 503;
  for (let t = at("17:30"); t < at("18:00"); t += MIN) await assert.rejects(tick(env, t), /503/);
  world.status = 200;
  assert.deepEqual(await run(at("18:00")), []);
  assert.equal(count("outbox"), 0);
});

test("a change is sent only after it was seen twice, and only to its group", async () => {
  const { put, run, world } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await put({ token: token("b"), lang: "en", places: [place({ group: "1.2" })] });
  await put({ token: token("c"), lang: "en", places: [place({ changes: false })] });
  await run(at("10:00"));
  const first = world.row;
  world.row = row({ 1.1: slots([15, 18]), 1.2: slots([20, 22]) });
  assert.deepEqual(await run(at("10:05")), []);
  world.row = first;
  assert.deepEqual(await run(at("10:10")), []);
  world.row = row({ 1.1: slots([15, 18]), 1.2: slots([20, 22]) });
  assert.deepEqual(await run(at("10:15"), at("10:25")), [[token("a"), "Schedule changed. Next outage at 15:00"]]);
  // The reminder follows the new plan.
  assert.deepEqual((await run(at("13:20"), at("14:40"))).map((x) => x[0]), [token("a"), token("c")]);
});

test("an emergency is announced, stops reminders and ends", async () => {
  const { put, run, world } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await run(at("12:00"));
  const plan = world.row;
  world.row = { ...plan, mode: "emergency" };
  const during = await run(at("12:05"), at("13:59"));
  assert.equal(during.length, 1);
  assert.match(during[0][1], /^Emergency outages have started/);
  world.row = plan;
  const after = await run(at("14:00"), at("14:20"));
  assert.equal(after.length, 1);
  assert.match(after[0][1], /^Emergency outages are over/);
});

test("a new day starts silently and its reminders work", async () => {
  const { put, run, world } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await run(at("23:50"));
  world.row = row({ 1.1: slots([3, 6]) }, { date: "2026-12-24" });
  assert.deepEqual(await run(at("00:00", 24), at("02:29", 24)), []);
  assert.deepEqual(await run(at("02:30", 24)), [[token("a"), "Outage planned at 03:00"]]);
});

test("yesterday's plan is never used", async () => {
  const { put, run } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await run(at("12:00"));
  assert.deepEqual(await run(at("13:20", 24), at("13:40", 24)), []);
});

test("an emergency that vanishes at midnight is not announced again", () => {
  const plan = (mode, date) => ({ mode, date, groups: {} });
  const now = at("00:20", 24);
  assert.deepEqual(compare(plan("emergency", "2026-12-23"), plan("normal", "2026-12-24"), now, "Europe/Kyiv", now), []);
  assert.deepEqual(compare(plan("normal", "2026-12-24"), plan("emergency", "2026-12-24"), now - 40 * MIN, "Europe/Kyiv", now), []);
});

test("outages added to a day without any are announced", () => {
  const next = { mode: "scheduled", date: "2026-12-23", groups: { 1.1: [{ from: 900, to: 1080, state: "off" }] } };
  const old = { mode: "normal", date: "2026-12-23", groups: {} };
  assert.deepEqual(compare(old, next, 0, "Europe/Kyiv", at("10:00")), [{ group: "1.1", notice: "changed", when: at("15:00") }]);
  assert.equal(compare(next, old, 0, "Europe/Kyiv", at("10:00"))[0].notice, "cleared");
});

test("phones without the app are forgotten", async () => {
  const { put, run, world, count } = setup();
  await put({ token: token("a"), lang: "en", places: [place()] });
  await put({ token: token("b"), lang: "en", places: [place()] });
  world.dead = [token("a")];
  await run(at("13:25"), at("13:30"));
  assert.equal(count("places"), 1);
  world.receipts = { t1: { status: "error", details: { error: "DeviceNotRegistered" } } };
  await run(at("13:31"), at("13:55"));
  assert.equal(count("places"), 0);
  assert.equal(count("receipts"), 0);
});
