import assert from "node:assert/strict";
import { bearing, dedupe, parseChannelPage, parseThreats } from "../services/radar/threat-parser.mjs";

const t = Date.parse("2026-12-18T20:00:00Z");
const one = (s) => parseThreats(s, "@kpszsu", 1, t);
const a = one("БпЛА на Сумщині курсом на Полтаву");
assert.equal(a.length, 1);
assert.equal(a[0].type, "shahed");
assert.equal(a[0].location, "Сумська обл. → Полтава");
assert(a[0].bearing > 150 && a[0].bearing < 200, "south");
const b = one("Група ударних БпЛА в районі Конотопа, рухається в напрямку Сум");
assert.equal(b[0].location, "Конотоп → Суми");
assert.equal(one("Ракета на Київ").length, 0, "destination only: skip");
assert.equal(one("Відбій загрози БпЛА у Харкові").length, 0);
assert.equal(one("Балістика та крилаті ракети з Курська").length, 0, "mixed/unknown: skip");
for (const x of ["БпЛА в районі Конотопа, працює ППО", "Влучання дрона у Харкові", "Приліт ракети в Харкові", "Вибухи у Харкові, атакують БпЛА", "Взрывы в Конотоп, дрон", "Шахед у Харкові, наша авіація працює"])
	assert.equal(one(x).length, 0, "air defence, own aircraft, hits: skip");
assert.deepEqual(one("БпЛА в районі Конотопа\nПрацює ППО у Харкові").map((x) => x.location), ["Конотоп"], "only the sensitive line is dropped");
const m = one("Шахеди над Одещиною\nКрилаті ракети над Харківщиною курсом на Київ");
assert.deepEqual(m.map((x) => x.type), ["shahed", "cruise_missile"]);
assert.equal(one("Нічого про дрони")[0], undefined);
const dd = dedupe([...one("БпЛА в районі Конотопа"), ...parseThreats("БпЛА в районі Конотопа", "@war_monitor", 2, t + 60000), ...parseThreats("БпЛА в районі Конотопа", "@war_monitor", 3, t + 90000)]);
assert.equal(dd.length, 1);
assert.equal(dd[0].confirmations, 2, "two different channels, repeats of one channel do not count");
assert.equal(bearing([0, 0], [0, 1]), 0);

const html = `<div class="tgme_widget_message" data-post="kpszsu/77"><div class="tgme_widget_message_text js-message_text">БпЛА на Сумщині<br/>курсом на Полтаву</div><time datetime="2026-12-18T19:58:00+00:00"></time></div>`;
const rows = parseChannelPage(html, "kpszsu");
assert.equal(rows.length, 1);
assert.equal(parseThreats(rows[0].text, "@kpszsu", rows[0].id, rows[0].time).length, 1);
console.log("threat parser ok");
