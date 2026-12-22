import assert from "node:assert/strict";
import { correctPower, fillGroups, kyivDate, parseDataset, parseSvitlo } from "../worker/outage-overlay.js";

const now = Date.parse("2026-12-23T08:00:00Z");
const today = "2026-12-23";
const key = String(Date.parse("2026-12-22T22:00:00Z") / 1000);
assert.equal(kyivDate(now), today);
const hours = (o = {}) =>
  Object.fromEntries(Array.from({ length: 24 }, (_, h) => [h + 1, o[h] || "yes"]));
const groups = [1, 2, 3, 4, 5, 6].flatMap((n) => [n + ".1", n + ".2"]);
const file = (over = {}, day = key) => ({
  lastUpdated: "2026-12-22T22:01:00.000Z",
  lastUpdateStatus: { ok: true },
  fact: { data: { [day]: Object.fromEntries(groups.map((g) => ["GPV" + g, hours(over[g])])) } },
});
const off = (list) => list.filter((s) => s.state === "off").map((s) => s.start);

const parsed = parseDataset(file({ 6.2: { 15: "no", 16: "no", 17: "first" } }), today);
assert.deepEqual(off(parsed.queues["6.2"]), ["15:00", "15:30", "16:00", "16:30", "17:00"]);
assert.equal(parsed.queues["1.1"].at(-1).end, "24:00");
assert.equal(parseDataset(file({}, String(Number(key) - 86400)), today), null, "yesterday");
assert.equal(parseDataset({ ...file(), lastUpdateStatus: { ok: false } }, today), null);
assert.equal(parseDataset(file({ 1.1: { 3: "new-value" } }), today), null);
const numbered = file();
numbered.fact.data[key] = Object.fromEntries(
  Array.from({ length: 12 }, (_, i) => ["GPV" + (i + 1), hours(i === 9 ? { 18: "second" } : {})]),
);
assert.deepEqual(off(parseDataset(numbered, today).queues["5.2"]), ["18:30"]);

const page = (marks = {}, date = "23.12.2026") =>
  groups
    .map((g) => {
      const cell = (h) => `<td class="${marks[g]?.[h] || "on"}">x</td>`;
      const list = Array.from({ length: 24 }, (_, h) => h);
      return `<table class="graph"><tr><td>${date}</td>${list.map((h) => `<td>${h}</td>`).join("")}</tr><tr><td>Черга ${g}</td>${list.map(cell).join("")}</tr></table>`;
    })
    .join("");
const outage = { 4.1: { 15: "off", 16: "f4" } };
const queues = parseSvitlo(page(outage), today);
assert.deepEqual(off(queues["4.1"]), ["15:00", "15:30", "16:00"]);
assert.equal(parseSvitlo(page({}, "22.12.2026"), today), null);
assert.equal(parseSvitlo(page({ 1.1: { 0: "noinfo" } }), today), null);
const row = { operator: "Op", date: today, mode: "scheduled", queues: { 4.1: queues["4.1"] } };
assert.equal(Object.keys(fillGroups(row, queues).queues).length, 12);
const other = parseSvitlo(page(), today);
assert.equal(fillGroups(row, other), row, "sources disagree: keep ours");

const realFetch = globalThis.fetch;
globalThis.fetch = async (url) => {
  if (url.endsWith("/kyiv.json") || url.endsWith("/poltava.json"))
    return Response.json(file({ 1.1: { 11: "no" } }));
  if (url.endsWith("/rivnenska-oblast")) return new Response(page(outage));
  return new Response("", { status: 404 });
};
const kept = { operator: "Keep", date: today, mode: "scheduled", queues: { 1.1: [] } };
const out = await correctPower(
  {
    updated_at: "x",
    regions: {
      kyiv: { mode: "emergency", date: today, queues: {} },
      "poltava-oblast": { mode: "normal", date: today, queues: {} },
      "rivne-oblast": row,
      "vinnytsia-oblast": kept,
    },
  },
  now,
);
globalThis.fetch = realFetch;
assert.equal(out.regions.kyiv.mode, "emergency");
assert.equal(out.regions["poltava-oblast"].mode, "scheduled");
assert.deepEqual(off(out.regions["poltava-oblast"].queues["1.1"]), ["11:00", "11:30"]);
assert.equal(Object.keys(out.regions["rivne-oblast"].queues).length, 12);
assert.equal(out.regions["vinnytsia-oblast"], kept);
console.log("outage correction checks passed");
