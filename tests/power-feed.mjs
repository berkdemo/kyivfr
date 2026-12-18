import assert from "node:assert/strict";
import fs from "node:fs";
import { buildPower } from "../services/ukraine-worker/feed.mjs";
import { parseDataset } from "../services/ukraine-worker/outage-data.mjs";
import { parseSvitloRegion, dmy } from "../services/ukraine-worker/svitlo.mjs";

const html = fs.readFileSync("tests/fixtures/svitlo-ivano-frankivsk.html", "utf8");
const sv = parseSvitloRegion(html);
const entries = [{ slug: "ivano-frankivsk-oblast", operator: "x", date: "2026-12-18", queues: sv.days[dmy("2026-12-18")], source_url: "https://svitlo.live/ivano-frankivska-oblast", updated_at: sv.updated_at }];

// dataset: synthetic but shaped like the real files
const hours = (f) => Object.fromEntries(Array.from({ length: 24 }, (_, i) => [i + 1, f(i + 1)]));
const day = Object.fromEntries(["1.1","1.2","2.1","2.2","3.1","3.2","4.1","4.2","5.1","5.2","6.1","6.2"].map((g) => [`GPV${g}`, hours((h) => (h === 8 ? "second" : h === 9 ? "no" : h === 10 ? "first" : "yes"))]));
const ds = parseDataset({ lastUpdated: "2026-12-18T09:55:58.935Z", fact: { today: 1797544800, data: { 1797544800: day } } });
assert.equal(ds.date, "2026-12-18");
assert.deepEqual(ds.queues["1.1"].slice(14, 20).map((s) => s.state), ["on", "off", "off", "off", "off", "on"]);
assert.equal(parseDataset({ lastUpdated: "2026-12-18T09:55:58.935Z", fact: { today: 1797544800, data: { 1797544800: { "GPV1.1": day["GPV1.1"] } } } }), null);
entries.push({ slug: "odesa-oblast", operator: "y", source_url: "https://github.com/Baskerville42/outage-data-ua", ...ds });

const p = buildPower(entries, Date.parse("2026-12-18T10:00:00Z"), "2026-12-18");
assert.equal(p.national_status, "scheduled_outages");
assert.equal(Object.keys(p.regions).length, 2);
assert.equal(buildPower(entries, Date.now(), "2026-12-19").regions["odesa-oblast"], undefined, "stale day dropped");
console.log("power feed ok");
