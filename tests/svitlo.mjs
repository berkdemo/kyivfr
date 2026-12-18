import assert from "node:assert/strict";
import fs from "node:fs";
import { parseSvitloRegion } from "../services/ukraine-worker/svitlo.mjs";

const html = fs.readFileSync(process.argv[2] || "tests/fixtures/svitlo-ivano-frankivsk.html", "utf8");
const r = parseSvitloRegion(html);
assert(r, "parsed");
assert.equal(r.updated_at, "2026-12-18T09:00:00.000Z");
const today = r.days["18.12.2026"];
assert.equal(Object.keys(today).length, 12);
assert.equal(today["1.1"].length, 48);
const off = (q) => today[q].filter((s) => s.state === "off").map((s) => s.start);
assert.deepEqual(off("1.1"), ["18:00", "18:30", "19:00", "19:30"]);
assert.equal(today["1.2"].find((s) => s.start === "08:00").state, "on");
assert.equal(today["1.2"].find((s) => s.start === "08:30").state, "off");
assert.equal(today["3.2"].filter((s) => s.state === "off")[0].start, "11:30");
assert.equal(r.days["19.12.2026"], undefined, "tomorrow unpublished -> no data");
// fail closed
assert.equal(parseSvitloRegion("<html></html>"), null);
const bad = parseSvitloRegion(html.replace('class="f5"', 'class="zzz"'));
assert.equal(bad.days["18.12.2026"]["1.2"], undefined, "untrusted row is dropped, not guessed");
assert.equal(bad.days["18.12.2026"]["1.1"].length, 48);
assert.equal(parseSvitloRegion(html.replace('id="chergra1.1"', 'id="x"')), null);
console.log("svitlo ok");
