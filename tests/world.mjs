import assert from "node:assert/strict";
import test from "node:test";
import worker, { collect, parseDay, parseFeed, settle } from "../worker/world.js";

const WIKI = `{{Current events|year=2026|month=12|day=22|top=yes}}
<!-- All news items below this line -->
'''Armed conflicts and attacks'''
*[[Middle Eastern crisis (2023–present)|Middle Eastern crisis]]
**[[Yemeni civil war (2014–present)|Yemeni civil war]]
***At least 17 people are killed in [[Sanaa]]. [https://www.reuters.com/a (Reuters)] [https://x.test/b (''Dhaka Tribune'' {{small|in Bengali}})]
*Around 20 people have been killed in [[South Sudan]]'s [[Warrap (state)|Warrap]] state&nbsp;.<ref>x</ref> [https://n.test/c ([[The New Arab]])]
*An unsourced claim
'''Sports
*A [[Kenya]]n law, with a {{nowrap|5 million}} fine. [http://old.test/x (Old)] [https://afp.test/d]
{{Current events|bottom=yes}}`;

test("a day's page becomes plain sourced events", () => {
  assert.deepEqual(parseDay(WIKI, "2026-12-22"), [
    {
      date: "2026-12-22",
      desk: "Armed conflicts and attacks",
      topic: "Yemeni civil war",
      text: "At least 17 people are killed in Sanaa.",
      links: [
        { name: "Reuters", url: "https://www.reuters.com/a" },
        { name: "Dhaka Tribune", url: "https://x.test/b" },
      ],
    },
    {
      date: "2026-12-22",
      desk: "Armed conflicts and attacks",
      topic: "",
      text: "Around 20 people have been killed in South Sudan's Warrap state.",
      links: [{ name: "The New Arab", url: "https://n.test/c" }],
    },
    {
      date: "2026-12-22",
      desk: "Sports",
      topic: "",
      text: "A Kenyan law, with a 5 million fine.",
      links: [{ name: "afp.test", url: "https://afp.test/d" }],
    },
  ]);
});

const ITEM = `<item><title>It&#039;s time</title><link>https://globalvoices.org/1/</link><dc:creator><![CDATA[Ann Lee]]></dc:creator>
<pubDate>Tue, 22 Dec 2026 08:19:18 +0000</pubDate><description><![CDATA[A <b>short</b> summary.]]></description></item>`;

test("articles keep title, summary, author and link", () => {
  assert.deepEqual(parseFeed(`<rss>${ITEM}<item><title>Bad</title><link>javascript:x</link></item></rss>`), [
    { title: "It's time", deck: "A short summary.", author: "Ann Lee", url: "https://globalvoices.org/1/", at: Date.parse("2026-12-22T08:19:18Z") },
  ]);
});

test("a new or edited text waits for the next collection", () => {
  const item = (text) => ({ date: "d", text, links: [{ url: "u" }] });
  assert.deepEqual(settle([item("a")], [], []), []);
  assert.deepEqual(settle([item("a")], [], ["a"]), [item("a")]);
  assert.deepEqual(settle([item("vandal")], [item("a")], ["a"]), [item("a")]);
  assert.deepEqual(settle([], [item("a")], ["a"]), []);
});

test("collected twice, served without internals, and kept when a source fails", async () => {
  let stored = null;
  let down = false;
  const env = { NEWS: { get: async () => JSON.parse(stored), put: async (_, v) => (stored = v) } };
  const read = () => worker.fetch(new Request("https://w/"), env);
  globalThis.fetch = async (url) => {
    if (url.includes("globalvoices")) return new Response(`<rss>${ITEM}</rss>`);
    if (down) return new Response("", { status: 429 });
    const titles = new URL(url).searchParams.get("titles").split("|");
    assert.equal(titles[1], "Portal:Current events/2026 December 22");
    return Response.json({
      query: { pages: [{ title: titles[1], revisions: [{ slots: { main: { content: WIKI } } }] }, { title: titles[0], missing: true }] },
    });
  };
  const now = Date.parse("2026-12-23T01:00:00Z");
  assert.equal((await read()).status, 503);
  await collect(env, now);
  assert.equal((await read()).status, 503);
  await collect(env, now + 900000);
  down = true;
  await assert.rejects(collect(env, now + 1800000), /Wikipedia answered 429/);
  const body = await (await read()).json();
  assert.equal(body.events.length, 3);
  assert.equal(body.articles.length, 1);
  assert.equal(body.eventsAt, now + 900000);
  assert.equal(body.articlesAt, now + 1800000);
  assert.equal(body.seen, undefined);
});
