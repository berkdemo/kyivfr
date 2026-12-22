import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "../worker/briefs.js";

const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("worker/briefs.sql", "utf8"));

function wrap(q) {
  const stmt = sql.prepare(q);
  const api = {
    all: async () => ({ results: stmt.all() }),
    first: async (col) => {
      const row = stmt.get();
      if (!row) return null;
      return col ? row[col] : row;
    },
    run: async () => ({ meta: stmt.run() }),
    bind: (...args) => ({
      all: async () => ({ results: stmt.all(...args) }),
      first: async (col) => {
        const row = stmt.get(...args);
        if (!row) return null;
        return col ? row[col] : row;
      },
      run: async () => ({ meta: stmt.run(...args) }),
    }),
  };
  return api;
}

const DB = {
  prepare: wrap,
  batch: async (rows) => Promise.all(rows.map((r) => r.run())),
};

let batch = 0;
global.fetch = async (url) =>
  new Response(
    String(url).includes("ukrinform")
      ? Array.from({ length: 12 }, (_, i) => {
          const id = 1000 + batch * 12 + i;
          return (
            "<item><title>Community " +
            id +
            "a " +
            id +
            "b " +
            id +
            "c " +
            id +
            "d receives news</title><pubDate>" +
            new Date(Date.now() - 60000).toUTCString() +
            "</pubDate><link>https://www.ukrinform.net/world/" +
            id +
            "-story.html</link><description>Local journalists have published an update today.</description></item>"
          );
        }).join("")
      : "",
    { status: String(url).includes("ukrinform") ? 200 : 503 },
  );

async function tick() {
  let job;
  worker.scheduled(
    null,
    { DB },
    {
      waitUntil(p) {
        job = p;
      },
    },
  );
  await job;
}

await tick();
const first = sql.prepare("SELECT count(*) n FROM briefs").get().n;
assert.ok(first > 0, "ingest should store English Ukrinform items");
batch = 1;
await tick();
assert.ok(sql.prepare("SELECT count(*) n FROM briefs").get().n >= first);

const env = { DB };
const stories = await worker.fetch(
  new Request("https://thekyivfrontline.com/data/stories.json"),
  env,
  { waitUntil() {} },
);
assert.equal(stories.status, 200);
const list = await stories.json();
assert.ok(Array.isArray(list) && list.length > 0);
assert.ok(list.every((s) => s.translations?.en?.title));
assert.ok(list.every((s) => !/[\u0400-\u04ff]/.test(s.translations.en.title)));
assert.ok(!list.some((s) => String(s.id).startsWith("ukraine-daily-")));
assert.ok(JSON.stringify(list).length < 900000);

const status = await worker.fetch(
  new Request("https://thekyivfrontline.com/data/briefs-status.json"),
  env,
  { waitUntil() {} },
);
assert.equal(status.status, 200);
const st = await status.json();
assert.equal(st.ok, true);
assert.ok(st.stored >= first);

const rss = await worker.fetch(
  new Request("https://thekyivfrontline.com/rss.xml"),
  env,
  { waitUntil() {} },
);
assert.equal(rss.status, 200);
assert.match(await rss.text(), /<rss /);

const missing = await worker.fetch(
  new Request("https://thekyivfrontline.com/article/brief-0-1"),
  env,
  { waitUntil() {} },
);
assert.equal(missing.status, 404);

const broken = {
  prepare() {
    const fail = () => {
      throw new Error("D1_ERROR: quota");
    };
    return {
      run: async () => fail(),
      all: async () => fail(),
      first: async () => fail(),
      bind: () => ({
        run: async () => fail(),
        all: async () => fail(),
        first: async () => fail(),
      }),
    };
  },
};
const failedStories = await worker.fetch(
  new Request("https://thekyivfrontline.com/data/stories.json"),
  { DB: broken },
  { waitUntil() {} },
);
assert.equal(failedStories.status, 500);
assert.equal((await failedStories.json()).ok, false);

console.log("briefs worker checks passed", { first, listed: list.length });
