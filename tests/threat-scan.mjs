import assert from "node:assert/strict";
import scanner, { scan } from "../worker/threat-scan.js";

const now = Date.parse("2026-12-18T20:00:00Z");
const page = (rows) => rows.map(([id, text, iso]) => `<div data-post="kpszsu/${id}"><div class="tgme_widget_message_text">${text}</div><time datetime="${iso}"></time></div>`).join("");
globalThis.fetch = async () => new Response(page([
	[1, "БпЛА на Сумщині курсом на Полтаву", "2026-12-18T19:55:00+00:00"],
	[2, "БпЛА на Харківщині", "2026-12-18T18:00:00+00:00"], // too old
	[3, "Відбій тривоги", "2026-12-18T19:58:00+00:00"],
]));
const { found, status } = await scan({ THREAT_CHANNELS: "kpszsu" }, now);
assert.equal(found.length, 1);
assert.equal(status.kpszsu, 1);
assert.equal(found[0].location, "Сумська обл. → Полтава");

const kv = new Map();
const env = { THREATS: { get: async (k, t) => (kv.has(k) ? (t === "json" ? JSON.parse(kv.get(k)) : kv.get(k)) : null), put: async (k, v) => kv.set(k, v) }, THREAT_CHANNELS: "kpszsu", ALLOWED_ORIGIN: "https://x.example" };
assert.equal((await scanner.fetch(new Request("https://w/api/threats"), env)).status, 503, "offline until first scan");
let p; await scanner.scheduled(null, env, { waitUntil: (x) => (p = x) }); await p;
const res = await scanner.fetch(new Request("https://w/api/threats", { headers: { Origin: "https://x.example" } }), env);
assert.equal(res.status, 200);
assert.equal(res.headers.get("access-control-allow-origin"), "https://x.example");
console.log("threat scan ok");
