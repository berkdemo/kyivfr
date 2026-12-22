import assert from "node:assert/strict";
import test from "node:test";
import { airRaid, fromNws } from "../src/countries.ts";
import { fromGdacs, fromUsgs, near } from "../src/hazards.ts";
import { current, reminders, runs, usable } from "../src/schedule.ts";
import { dayIn, instant } from "../src/time.ts";

const tz = "Europe/Kyiv";
const hhmm = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
/** One letter per half hour: 1 on, 0 off, ? possible. */
const row = (spec, extra = {}) => ({
  operator: "Test",
  mode: "scheduled",
  date: "2026-12-23",
  updated_at: "2026-12-23T00:00:00Z",
  queues: {
    1.1: [...spec].map((c, i) => ({
      start: hhmm(i * 30),
      end: hhmm(i * 30 + 30),
      state: { 1: "on", 0: "off", "?": "possible" }[c],
    })),
  },
  ...extra,
});
const day = "1".repeat(16) + "0".repeat(8) + "1".repeat(20) + "0".repeat(4);
const at = (time) => Date.parse(`2026-12-23T${time}:00+02:00`);
const place = { id: 1, name: "Lviv", country: "UA", lat: 49.8, lon: 24, group: "1.1", remind: 30 };

test("local times become the right instant, also when clocks change", () => {
  assert.equal(new Date(instant("2026-12-23", 480, tz)).toISOString(), "2026-12-23T06:00:00.000Z");
  assert.equal(new Date(instant("2026-12-23", 1440, tz)).toISOString(), "2026-12-23T22:00:00.000Z");
  assert.equal(new Date(instant("2026-03-29", 120, tz)).toISOString(), "2026-03-29T00:00:00.000Z");
  assert.equal(new Date(instant("2026-03-29", 300, tz)).toISOString(), "2026-03-29T02:00:00.000Z");
  assert.equal(new Date(instant("2026-10-25", 720, tz)).toISOString(), "2026-10-25T10:00:00.000Z");
  assert.equal(dayIn(tz, Date.parse("2026-12-22T22:30:00Z")), "2026-12-23");
});

test("slots join into runs", () => {
  assert.deepEqual(runs(row(day), "1.1"), [
    { from: 0, to: 480, state: "on" },
    { from: 480, to: 720, state: "off" },
    { from: 720, to: 1320, state: "on" },
    { from: 1320, to: 1440, state: "off" },
  ]);
  assert.deepEqual(runs(row(day), "9.9"), []);
});

test("the current state never guesses past midnight", () => {
  assert.deepEqual(current(row(day), "1.1", tz, at("07:00")), {
    state: "on",
    until: at("08:00"),
    nextOff: at("08:00"),
  });
  assert.equal(current(row(day), "1.1", tz, at("09:00")).until, at("12:00"));
  assert.deepEqual(current(row(day), "1.1", tz, at("23:00")), { state: "off", until: null, nextOff: null });
});

test("a plan is only used for its own day and while it is in force", () => {
  assert.equal(usable(row(day), tz, at("09:00")), "ok");
  assert.equal(usable(row(day), tz, at("09:00") + 86400000), "outdated");
  assert.equal(usable(row(day, { mode: "emergency" }), tz, at("09:00")), "emergency");
  assert.equal(usable(row(day, { mode: "normal", queues: null }), tz, at("09:00")), "normal");
  assert.equal(usable(undefined, tz, at("09:00")), "missing");
});

test("reminders cover future changes only", () => {
  const plan = (r, p = place, now = at("06:00")) =>
    reminders([p], () => ({ row: r, timeZone: tz }), now).map((x) => [x.change, x.at]);
  assert.deepEqual(plan(row(day)), [
    ["off", at("07:30")],
    ["on", at("11:30")],
    ["off", at("21:30")],
  ]);
  assert.deepEqual(plan(row(day), place, at("07:45")), [
    ["on", at("11:30")],
    ["off", at("21:30")],
  ]);
  assert.deepEqual(plan(row(day, { mode: "emergency" })), []);
  assert.deepEqual(plan(row(day), { ...place, remind: null }), []);
  const unsure = "1".repeat(16) + "0".repeat(8) + "?".repeat(4) + "1".repeat(20);
  assert.deepEqual(plan(row(unsure)), [["off", at("07:30")]]);
  const busy = reminders(
    Array.from({ length: 40 }, (_, id) => ({ ...place, id })),
    () => ({ row: row(day), timeZone: tz }),
    at("06:00"),
  );
  assert.equal(busy.length, 60);
});

test("an old or incomplete alert feed is unknown, never clear", () => {
  const now = at("12:00");
  const feed = (age) => ({
    updated_at: new Date(now - age).toISOString(),
    regions: { kyiv: { alert_active: true }, "lviv-oblast": { alert_active: false } },
  });
  assert.equal(airRaid(feed(30000), "kyiv", now), "active");
  assert.equal(airRaid(feed(30000), "lviv-oblast", now), "clear");
  assert.equal(airRaid(feed(30000), "crimea", now), "unknown");
  assert.equal(airRaid(feed(30000), undefined, now), "unknown");
  assert.equal(airRaid(feed(600000), "lviv-oblast", now), "unknown");
  assert.equal(airRaid(null, "kyiv", now), "unknown");
});

test("hazards are read and matched by distance", () => {
  const quakes = fromUsgs({
    features: [
      {
        id: "a",
        geometry: { type: "Point", coordinates: [28.5, 40.8, 10] },
        properties: { mag: 6.2, title: "M 6.2", alert: null, time: 1, url: "u" },
      },
    ],
  });
  assert.equal(quakes[0].level, "orange");
  assert.equal(near(quakes, { lat: 41, lon: 29 }).length, 1);
  assert.equal(near(quakes, { lat: 52.5, lon: 13.4 }).length, 0);
  const event = (eventtype, iscurrent) => ({
    geometry: { type: "Point", coordinates: [0, 0] },
    properties: { eventtype, eventid: 1, iscurrent, alertlevel: "Red", name: "x", fromdate: "2026-12-22T20:00:00" },
  });
  const events = fromGdacs({ features: [event("TC", "true"), event("EQ", "true"), event("FL", "false")] });
  assert.deepEqual(events.map((e) => [e.kind, e.level, e.at]), [["cyclone", "red", Date.parse("2026-12-22T20:00:00Z")]]);
});

test("cancelled, test and minor weather messages are dropped", () => {
  const p = { id: "1", status: "Actual", messageType: "Alert", severity: "Severe", event: "Flood", sent: "2026-12-22T17:32:00-06:00" };
  const out = fromNws({
    features: [p, { ...p, messageType: "Cancel" }, { ...p, status: "Test" }, { ...p, severity: "Minor" }].map((properties) => ({ properties })),
  });
  assert.equal(out.length, 1);
  assert.equal(out[0].level, "orange");
});
