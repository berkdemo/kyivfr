import fs from "node:fs";
import { execFileSync } from "node:child_process";
const file = "data/losses.json",
  old = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file)) : null;
const api = "https://russianwarship.rip/api/v2/statistics/latest";
const { data } = JSON.parse(
  execFileSync("curl", ["-fsSL", "--max-time", "25", api]),
);
const keys = {
  Personnel: "personnel_units",
  Tanks: "tanks",
  Artillery: "artillery_systems",
  Armored: "armoured_fighting_vehicles",
  Aircraft: "planes",
  Helicopters: "helicopters",
  Ships: "warships_cutters",
  Drones: "uav_systems",
};
const date = data.date;
if (
  new Date(date).toISOString().slice(0, 10) !== date ||
  date < old?.date ||
  Date.parse(date) > Date.now() + 86400000
)
  throw Error("Bad report date");
const totals = {},
  deltas = {};
for (const [k, v] of Object.entries(keys)) {
  const t = data.stats[v],
    d = data.increase[v];
  if (
    !Number.isSafeInteger(t) ||
    !Number.isSafeInteger(d) ||
    d < 0 ||
    d > t ||
    t < (old?.totals[k] ?? 1)
  )
    throw Error("Invalid change: " + k);
  totals[k] = t;
  deltas[k] = d;
}
const sourceUrl = date === old?.date ? old.sourceUrl : data.resource;
if (
  !/^https:\/\/(www\.facebook\.com\/GeneralStaff\.ua\/|mod\.gov\.ua\/)/.test(
    sourceUrl,
  )
)
  throw Error("Invalid report source");
fs.writeFileSync(
  file + ".tmp",
  JSON.stringify({ date, sourceUrl, totals, deltas }, null, 2),
);
fs.renameSync(file + ".tmp", file);
console.log(date);
