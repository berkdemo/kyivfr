import assert from "node:assert/strict";
import fs from "node:fs";
import { update, read } from "../scripts/update-feed.mjs";
const dir = fs.mkdtempSync("dist/check-");
fs.cpSync("data", dir + "/data", { recursive: true });
fs.symlinkSync(fs.realpathSync("media"), dir + "/media", "dir");
process.chdir(dir);
try {
  const list = read("stories");
  const next = {
    ...list[0],
    id: "example-later",
    publishedAt: "2026-12-17T23:00:00Z",
  };
  delete next.legacyId;
  delete next.translations.uk;
  fs.writeFileSync("new.json", JSON.stringify([next, next]));
  assert.equal(update("new.json").length, list.length + 1);
  assert(fs.existsSync("data/archive/2026-12-18.json"));
  assert(fs.existsSync("data/archive/2026-12-17.json"));
  const before = fs.readFileSync("data/stories.json", "utf8");
  fs.writeFileSync(
    "bad.json",
    JSON.stringify([
      { ...next, source: { name: "Bad", url: "javascript:alert(1)" } },
    ]),
  );
  assert.throws(() => update("bad.json"));
  assert.equal(fs.readFileSync("data/stories.json", "utf8"), before);
  console.log(
    "Duplicate, Kyiv day rollover, archive, invalid source rejection passed",
  );
} finally {
  process.chdir("../..");
  fs.rmSync(dir, { recursive: true });
}
