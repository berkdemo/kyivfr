import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import worker from "../worker/briefs.js";
const sql = new DatabaseSync(":memory:");
sql.exec(readFileSync("worker/briefs.sql", "utf8"));
const DB = {
	prepare(q) {
		const stmt = sql.prepare(q);
		return {
			all: () => ({ results: stmt.all() }),
			bind: (...args) => ({ run: () => ({ meta: stmt.run(...args) }) }),
		};
	},
	batch: (rows) => rows.map((r) => r.run()),
};
let batch = 0;
global.fetch = async (url) =>
	new Response(
		url.includes("ukrinform")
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
		{ status: url.includes("ukrinform") ? 200 : 503 },
	);
async function check(n) {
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
	assert.equal(sql.prepare("SELECT count(*) n FROM briefs").get().n, n);
}
await check(12);
await check(12);
for (batch = 1; batch <= 10; batch++)
	await check(Math.min(100, (batch + 1) * 12));
