window.hub = (() => {
	const l = (en, ua, tr) => (lang === "uk" ? ua : lang === "tr" ? tr : en);
	const keys = Object.keys(uaRegions),
		name = (s) => uaRegions[s][lang === "uk" ? 1 : 0];
	const label = () => l("Ukraine", "Україна", "Ukrayna");
	const path = (s = "", view = "") =>
		"/ukraine" +
		(s ? "/" + s : "") +
		"?lang=" +
		lang +
		(view ? "&view=" + view : "");
	const directory = () => l("All regions", "Усі регіони", "Tüm bölgeler");
	const titles = () => ({
		power: l("Power outage schedules", "Графіки відключень", "Kesinti takvimi"),
		economy: l(
			"Economy · FX & fuel",
			"Економіка · Валюта та пальне",
			"Ekonomi · Döviz ve yakıt",
		),
		pulse: l("Regional pulse", "Новини регіонів", "Bölge haberleri"),
	});
	const missing = () => l("Unavailable", "Немає даних", "Veri yok");
	const age = (t) =>
		Math.max(0, Math.floor((Date.now() - Date.parse(t)) / 60000));
	const stamp = (t, limit) =>
		t
			? "<small>" +
				day(t) +
				" · " +
				clock(t) +
				" " +
				l("Kyiv", "Київ", "Kıyiv") +
				(age(t) > limit
					? " · " +
						l("Last updated", "Оновлено", "Son güncelleme") +
						" " +
						age(t) +
						" " +
						l("min ago", "хв тому", "dk önce")
					: "") +
				"</small>"
			: "";
	const mode = (k) =>
		({
			normal: l("Normal", "Без обмежень", "Normal"),
			scheduled: l(
				"Scheduled outages",
				"Планові відключення",
				"Planlı kesinti",
			),
			emergency: l("Emergency", "Аварійні відключення", "Acil kesinti"),
		})[k?.replace("_outages", "")] || missing();
	let [t, p, u] = window.hubSeed || [],
		current = "",
		timer,
		loading = false,
		liveFx = null;
	try {
		liveFx = JSON.parse(localStorage.getItem("kf-fx-live") || "null");
	} catch {}
	function officialFx() {
		if (u && !u.demo && u.fx?.nbu?.usd > 0 && u.fx.nbu.eur > 0) return u.fx.nbu;
		if (liveFx?.usd > 0 && liveFx?.eur > 0) return liveFx;
		return null;
	}
	function rememberFx(value) {
		if (!(value?.usd > 0) || !(value?.eur > 0)) return;
		liveFx = {
			usd: Number(value.usd),
			eur: Number(value.eur),
			updated_at: value.updated_at || new Date().toISOString(),
		};
		try {
			localStorage.setItem("kf-fx-live", JSON.stringify(liveFx));
		} catch {}
	}
	async function refreshRates() {
		const headers = { Accept: "application/json" };
		const pull = async (url) => {
			const r = await fetch(url, {
				headers,
				cache: "no-store",
				signal: AbortSignal.timeout(8000),
			});
			if (!r.ok) throw Error();
			return r.json();
		};
		try {
			const rows = await pull(
				"https://bank.gov.ua/NBUStatService/v1/statdirectory/exchange?json",
			);
			const rate = (cc) => Number(rows.find((x) => x.cc === cc)?.rate);
			const usd = rate("USD"),
				eur = rate("EUR");
			if (usd > 0 && eur > 0)
				return rememberFx({
					usd,
					eur,
					updated_at: new Date().toISOString(),
				});
		} catch {}
		try {
			const rows = await pull("https://api.monobank.ua/bank/currency");
			const pair = (code) =>
				rows.find((x) => x.currencyCodeA === code && x.currencyCodeB === 980);
			const mid = (row) =>
				Number(row?.rateCross || (row?.rateBuy + row?.rateSell) / 2);
			const usd = mid(pair(840)),
				eur = mid(pair(978));
			if (usd > 0 && eur > 0)
				rememberFx({ usd, eur, updated_at: new Date().toISOString() });
		} catch {}
	}
	const live = (r) =>
		r?.alert_active && (age(r.updated_at || t.updated_at) < 2);
	function links(list) {
		return list
			.map(
				(s) =>
					'<a href="' +
					path(s) +
					'">' +
					name(s) +
					(live(t?.regions[s]) ? '<i class="alertpin"></i>' : "") +
					"</a>",
			)
			.join("");
	}
	function stories(s, n) {
		const a = (
			s
				? u?.regions[s]?.headlines || []
				: Object.values(u?.regions || {}).flatMap((x) => x.headlines)
		)
			.sort((a, b) => b.published_at.localeCompare(a.published_at))
			.slice(0, n);
		return (
			a
				.map(
					(h) =>
						'<div class="dispatch"><b>' +
						esc(h.category) +
						"</b> " +
						stamp(h.published_at, 180) +
						'<a href="' +
						safe(h.url) +
						'">' +
						esc(lang === "uk" ? h.title_ua : h.title_en) +
						"</a>" +
						(s ? "<small>" + esc(h.source_name) + "</small>" : "") +
						"</div>",
				)
				.join("") || missing()
		);
	}
	function strip() {
		const fx = officialFx(),
			fuel = u?.fuel_avg_uah;
		const value = (n) => (Number.isFinite(n) ? n.toFixed(2) : "—");
		const cell = (href, title, body, time) =>
			'<a href="' +
			href +
			'"><b>' +
			title +
			"</b><span>" +
			body +
			"</span>" +
			(time ? "<small>" + day(time) + "</small>" : "") +
			"</a>";
		const count =
			t && age(t.updated_at) < 2
				? Object.values(t.regions).filter(live).length
				: null;
		return (
			'<div class="national">' +
			cell(
				path("", "power"),
				l("Scheduled Outages", "Графіки відключень", "Planlı kesintiler"),
				p && age(p.updated_at) < 1440 ? Object.keys(p.regions).length+" "+l("areas","регіонів","bölge") : "—",
				p?.updated_at,
			) +
			cell(
				"/radar",
				l("Air Alerts", "Повітряні тривоги", "Hava alarmları"),
				count === null ? "—" : String(count),
				count === null ? null : t.updated_at,
			) +
			cell(
				path("", "economy"),
				l("Exchange Rates", "Курси валют", "Döviz kurları") + " · NBU",
				"USD/UAH " + value(fx?.usd) + " &nbsp; EUR/UAH " + value(fx?.eur),
				fx?.updated_at,
			) +
			cell(
				path("", "fuel"),
				l("Gas Station Prices", "Ціни на пальне", "Akaryakıt fiyatları") +
					" · ₴/L",
				"A-95 " +
					value(fuel?.a95) +
					" &nbsp; " +
					l("Diesel", "ДП", "Dizel") +
					" " +
					value(fuel?.diesel) +
					" &nbsp; LPG " +
					value(fuel?.lpg),
				fuel?.updated_at,
			) +
			"</div>"
		);
	}
	function mega() {
		return (
			strip() +
			'<div class="megagrid"><section><h3>' +
			l("Dashboards", "Огляди", "Panolar") +
			'</h3><a href="/radar">' +
			tr("Live Radar") +
			"</a>" +
			Object.entries(titles())
				.map(([k, v]) => '<a href="' + path("", k) + '">' + v + "</a>")
				.join("") +
			"</section><section><h3>" +
			l("Major cities", "Головні міста", "Büyük şehirler") +
			'</h3><div class="cities">' +
			links(keys.slice(0, 12)) +
			'</div></section><section><h3><a href="' +
			path() +
			'">' +
			directory() +
			" ↗</a></h3>" +
			(Object.values(u?.regions||{}).some(x=>x.headlines?.length)?stories("", 2):links(["kyiv-oblast","lviv-oblast","odesa-oblast"])) +
			"</section></div>"
		);
	}
	const pmCtx = {
		data: () => p,
		name,
		path,
		keys,
		stamp,
	};
	function economy(s,fuelOnly=false) {
		if (!u) return missing();
		const a = officialFx(),
			b = !u.demo && u.fx?.privatbank,
			local = u.demo ? null : u.regions[s]?.fuel_local_uah,
			f = local || u.fuel_avg_uah;
		const rates=(
			"<table><thead><tr><th>UAH</th><th>NBU</th><th>PrivatBank · " +
			l("Buy / Sell", "Купівля / Продаж", "Alış / Satış") +
			"</th></tr></thead><tbody>" +
			["usd", "eur"]
				.map(
					(k) =>
						"<tr><th>" +
						k.toUpperCase() +
						"</th><td>" +
						(a ? a[k].toFixed(2) : "—") +
						"</td><td>" +
						(b
							? b[k + "_buy"].toFixed(2) + " / " + b[k + "_sell"].toFixed(2)
							: "—") +
						"</td></tr>",
				)
				.join("") +
			"</tbody></table>" +
			(a ? "NBU " + stamp(a.updated_at, 1440) : "") +
			(b ? "PrivatBank " + stamp(b.updated_at, 120) : "")
		);
		const pumps = !f
			? ""
			: "<h4>" +
			(local ? name(s) : label()) +
			' · UAH/L</h4><div class="hours">' +
			["a95_plus", "a95", "diesel", "lpg"]
				.map(
					(k, i) =>
						"<span>" +
						["A-95+", "A-95", l("Diesel", "Дизель", "Dizel"), "LPG"][i] +
						"<br><b>" +
						f[k].toFixed(2) +
						"</b></span>",
				)
				.join("") +
			"</div>" +
			stamp(f.updated_at, 1440);
		return (fuelOnly ? "" : rates) + pumps;
	}
	function page(s) {
		const a = t?.regions[s],
			at = a?.updated_at || t?.updated_at;
		const box = (k, body) =>
			'<section class="hubbox" id="ua-' +
			k +
			'"><h2>' +
			titles()[k] +
			"</h2>" +
			body +
			"</section>";
		const regionSelect =
			'<select id="uaRegion" aria-label="' +
			directory() +
			'"><option value="">' +
			directory() +
			"</option>" +
			keys
				.map(
					(k) =>
						'<option value="' +
						k +
						'" ' +
						(s === k ? "selected" : "") +
						">" +
						name(k) +
						"</option>",
				)
				.join("") +
			"</select>";
		const view =
			new URLSearchParams(location.search).get("view") ||
			(location.pathname.replace(/\/+$/, "") === "/power" ? "power" : "");
		if (!s && view === "power") return powerUI.index(pmCtx);
		if (!s) {
			const list = keys.filter((k) => k.endsWith("-oblast"));
			const dir =
				"<h2>24 " +
				l("oblasts", "області", "oblast") +
				" + " +
				name("kyiv") +
				'</h2><div class="places">' +
				links(["kyiv", ...list]) +
				"</div><h2>" +
				l("Cities and Crimea", "Міста та Крим", "Şehirler ve Kırım") +
				'</h2><div class="places">' +
				links(keys.filter((k) => !list.includes(k) && k !== "kyiv")) +
				"</div>";
			const content =
				view === "fuel" ? box("economy",economy("",true),u) : view === "economy"
						? box("economy", economy(""), u)
						: view === "pulse"
							? box("pulse", stories("", 30), u)
							: "";
			return regionSelect + strip() + content + dir;
		}
		return (
			'<div class="regionbar"><a href="' +
			path() +
			'">' +
			directory() +
			" ↗</a>" +
			regionSelect +
			'</div><div class="regionstatus"><a href="/radar">' +
			(live(a)
				? '<i class="alertpin"></i>' + l("Air alert", "Тривога", "Hava alarmı")
				: a && (age(at) < 2)
					? l("No regional alert reported", "Немає повідомлення про обласну тривогу", "Bölgesel alarm bildirilmedi")
					: missing()) +
			" ↗</a>" +
			(a && (age(at) < 2)
				? "<p>" + esc(lang === "uk" ? a.summary_ua : a.summary_en) + "</p>"
				: "") +
			stamp(at, 2) +
			"</div>" +
			powerUI.region(s, pmCtx) +
			box("economy", economy(s), u) +
			box("pulse", stories(s, 30), u)
		);
	}
	function update() {
		const host = document.getElementById("hubPage"),
			panel = document.getElementById("uaPanel");
		const typing = document.activeElement?.matches?.("input, select");
		if (host && !(typing && host.contains(document.activeElement))) {
			const focus = host.contains(document.activeElement)
				? document.activeElement.id
				: null;
			host.innerHTML = page(current);
			powerUI.bind(host, pmCtx);
			if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
		}
		if (panel && !panel.contains(document.activeElement))
			panel.innerHTML = mega();
		const summaries = document.getElementById("uaReports");
		if (summaries && t && !t.demo) {
			const active = keys.filter((s) => live(t.regions[s]));
			summaries.hidden = !active.length;
			summaries.innerHTML =
				"<strong>" +
				l(
					"Regional warnings",
					"Регіональні попередження",
					"Bölgesel uyarılar",
				) +
				"</strong> " +
				active
					.map(
						(k) =>
							'<a href="' +
							path(k) +
							'">' +
							name(k) +
							" · " +
							esc(t.regions[k].threat_level) +
							"</a>",
					)
					.join(" ");
		}
	}
	const kyivDate = () =>
		new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
	const QUEUE_KEY = /^\d{1,3}\.[12]$/;
	const SLOT_STATE = {
		on: "on",
		off: "off",
		possible: "possible",
		maybe: "possible",
		unknown: "possible",
		on_then_off: "off",
		off_then_on: "on",
		maybe_then_on: "on",
		off_then_maybe: "possible",
	};
	const OUTAGE_SLUG = {
		kyiv: "kyiv",
		dnipro: "dnipro",
		"kyiv-oblast": "kiivska-oblast",
		"vinnytsia-oblast": "vinnitska-oblast",
		"volyn-oblast": "volinska-oblast",
		"dnipropetrovsk-oblast": "dnipropetrovska-oblast",
		"donetsk-oblast": "donetska-oblast",
		"zhytomyr-oblast": "jitomirska-oblast",
		"zakarpattia-oblast": "zakarpatska-oblast",
		"zaporizhzhia-oblast": "zaporizka-oblast",
		"ivano-frankivsk-oblast": "ivano-frankivska-oblast",
		"kirovohrad-oblast": "kirovogradska-oblast",
		"luhansk-oblast": "luganska-oblast",
		"lviv-oblast": "lvivska-oblast",
		"mykolaiv-oblast": "mikolaivska-oblast",
		"odesa-oblast": "odeska-oblast",
		"poltava-oblast": "poltavska-oblast",
		"rivne-oblast": "rivnenska-oblast",
		"sumy-oblast": "sumska-oblast",
		"ternopil-oblast": "ternopilska-oblast",
		"kharkiv-oblast": "harkivska-oblast",
		"kherson-oblast": "hersonska-oblast",
		"khmelnytskyi-oblast": "hmelnitska-oblast",
		"cherkasy-oblast": "cherkaska-oblast",
		"chernivtsi-oblast": "chernivetska-oblast",
		"chernihiv-oblast": "chernigivska-oblast",
		"autonomous-republic-of-crimea": "avtonomna-respublika-krim",
	};
	const pad = (n) => String(n).padStart(2, "0");
	const hhmm = (m) => pad(Math.floor(m / 60)) + ":" + pad(m % 60);
	const slotState = (slot) => {
		if (slot && typeof slot === "object")
			return SLOT_STATE[slot.state] || "possible";
		return SLOT_STATE[slot] || "possible";
	};
	const normalizeSlots = (list) => {
		if (!Array.isArray(list) || ![24, 48].includes(list.length)) return null;
		if (list.length === 48)
			return list.map((slot, i) => ({
				start: hhmm(i * 30),
				end: i === 47 ? "24:00" : hhmm(i * 30 + 30),
				state: slotState(slot),
			}));
		return list.flatMap((slot, i) => {
			const raw = slot && typeof slot === "object" ? slot.state : slot;
			const pair =
				raw === "on_then_off"
					? ["on", "off"]
					: raw === "off_then_on"
						? ["off", "on"]
						: raw === "maybe_then_on"
							? ["possible", "on"]
							: raw === "off_then_maybe"
								? ["off", "possible"]
								: [slotState(slot), slotState(slot)];
			return pair.map((state, half) => ({
				start: hhmm(i * 60 + half * 30),
				end: i === 23 && half === 1 ? "24:00" : hhmm(i * 60 + half * 30 + 30),
				state,
			}));
		});
	};
	const normalizeRow = (row) => {
		if (!row || typeof row !== "object" || !row.date || !row.mode) return null;
		const queues = {};
		for (const [key, list] of Object.entries(row.queues || {})) {
			if (!QUEUE_KEY.test(key)) continue;
			const slots = normalizeSlots(list);
			if (slots) queues[key] = slots;
		}
		return {
			operator: row.operator || "Regional operator",
			mode: row.mode,
			date: row.date,
			queues,
			source_url: row.source_url || "https://thekyivfrontline.com/ukraine?view=power",
			updated_at: row.updated_at,
		};
	};
	const sanitizePower = (raw) => {
		if (!raw?.regions || raw.demo || !Number.isFinite(Date.parse(raw.updated_at)))
			return null;
		const regions = {};
		for (const [slug, row] of Object.entries(raw.regions)) {
			if (!Object.hasOwn(uaRegions, slug)) continue;
			const next = normalizeRow(row);
			if (next) regions[slug] = next;
		}
		return Object.keys(regions).length ? { ...raw, regions } : null;
	};
	const betterPower = (a, b) => {
		if (!a) return b;
		if (!b) return a;
		const ac = Object.keys(a.regions).length,
			bc = Object.keys(b.regions).length;
		if (bc !== ac) return bc > ac ? b : a;
		return Date.parse(b.updated_at) > Date.parse(a.updated_at) ? b : a;
	};
	async function readJSON(url, ms = 15000) {
		const r = await fetch(url, {
			cache: "no-cache",
			signal: AbortSignal.timeout(ms),
		});
		if (!r.ok) throw Error(String(r.status));
		return r.json();
	}
	async function loadPower() {
		const urls = ["/data/power.json", "/api/power"];
		if (payload.config.radarApiBase)
			urls.push(payload.config.radarApiBase.replace(/\/$/, "") + "/data/power.json");
		let best = null;
		for (const url of urls) {
			try {
				best = betterPower(best, sanitizePower(await readJSON(url)));
			} catch {}
			if (best && Object.keys(best.regions).length >= 20) break;
		}
		try {
			best = await mergeOutages(best);
		} catch {}
		return best;
	}
	const outageMode = (file) => {
		if (file?.emergencyActive) return "emergency";
		const day = file?.days?.today;
		const queues = day?.queues || {};
		const states = Object.values(queues).flat();
		if (states.length && states.every((s) => slotState(s) === "on"))
			return "normal";
		return "scheduled";
	};
	const rowFromOutage = (file) => {
		const day = file?.days?.today || file?.days?.tomorrow;
		if (!file || file.noData || !day?.queues) return null;
		const queues = {};
		for (const [key, list] of Object.entries(day.queues)) {
			if (!QUEUE_KEY.test(key)) continue;
			const slots = normalizeSlots(list);
			if (slots) queues[key] = slots;
		}
		if (!Object.keys(queues).length) return null;
		const updated = file.updatedAt || file.lastCheckedAt || new Date().toISOString();
		return {
			operator: day.operator || file.source || "Regional operator",
			mode: outageMode(file),
			date: day.date || kyivDate(),
			queues,
			source_url: /^https:\/\//.test(file.sourceUrl || "")
				? file.sourceUrl
				: "https://thekyivfrontline.com/ukraine?view=power",
			updated_at: Number.isFinite(Date.parse(updated))
				? new Date(updated).toISOString()
				: new Date().toISOString(),
		};
	};
	async function mergeOutages(base) {
		let index;
		try {
			index = await readJSON("/data/power-outages.json", 12000);
		} catch {
			return base;
		}
		const listed = Array.isArray(index?.regions) ? index.regions : [];
		const missing = Object.entries(OUTAGE_SLUG).filter(([slug]) => {
			if (base?.regions[slug]) return false;
			const hit = listed.find((r) => r.slug === OUTAGE_SLUG[slug]);
			return hit && !hit.noData;
		});
		if (!missing.length) return base;
		const extra = await Promise.all(
			missing.map(async ([slug, outage]) => {
				try {
					const file = await readJSON("/data/power-outages/" + outage + ".json", 12000);
					const row = rowFromOutage(file);
					return row ? [slug, row] : null;
				} catch {
					return null;
				}
			}),
		);
		const regions = { ...(base?.regions || {}) };
		for (const pair of extra) if (pair) regions[pair[0]] = pair[1];
		if (!Object.keys(regions).length) return base;
		const stamp =
			base?.updated_at ||
			(Number.isFinite(Date.parse(index.updatedAt))
				? new Date(index.updatedAt).toISOString()
				: new Date().toISOString());
		return {
			updated_at: stamp,
			national_status: base?.national_status || "scheduled_outages",
			national_note_en: base?.national_note_en || "Regional outage schedules.",
			national_note_ua: base?.national_note_ua || "Регіональні графіки відключень.",
			regions,
		};
	}
	async function refresh() {
		if (loading || document.hidden || window.prebuilding) return;
		loading = true;
		const rates = refreshRates();
		const threatBase =
			payload.config.regionalAlertsOnly && payload.config.radarApiBase
				? payload.config.radarApiBase
				: "";
		const results = await Promise.all([
			(async () => {
				try {
					const x = await readJSON(threatBase + "/data/threats.json", 9000);
					if (x?.regions && !x.demo && Number.isFinite(Date.parse(x.updated_at)))
						return x;
				} catch {}
			})(),
			loadPower(),
			(async () => {
				try {
					const x = await readJSON("/data/ukraine-pulse.json", 9000);
					if (x?.regions && !x.demo && Number.isFinite(Date.parse(x.updated_at)))
						return x;
				} catch {}
			})(),
		]);
		t = results[0] || null;
		p = results[1] || p;
		if (p) p = sanitizePower(p) || p;
		u = results[2] || u;
		loading = false;
		update();
		await rates;
	}
	function mount(s) {
		current = s || "";
		const nav = document.querySelector("nav"),
			bar = nav.querySelector("div");
		document.getElementById("uaPanel")?.remove();
		bar.insertAdjacentHTML(
			"afterbegin",
			'<button id="uaToggle" aria-controls="uaPanel" aria-expanded="false">' +
				label() +
				" ▾</button>",
		);
		nav.insertAdjacentHTML(
			"afterend",
			'<section class="hub" id="uaPanel" hidden></section>',
		);
		const panel = document.getElementById("uaPanel"),
			btn = document.getElementById("uaToggle");
		const toggle = (open) => {
			panel.hidden = !open;
			btn.setAttribute("aria-expanded", String(open));
			if (open) {
				panel.innerHTML = mega();
				refresh();
			}
		};
		btn.onclick = () => {
			toggle(hovered || panel.hidden);
			hovered = false;
		};
		let pending,
			hide,
			hovered = false;
		btn.onpointerenter = (e) => {
			clearTimeout(hide);
			if (e.pointerType === "mouse" && innerWidth > 950)
				pending = setTimeout(() => {
					if (panel.hidden) {
						hovered = true;
						toggle(true);
					}
				}, 180);
		};
		btn.onpointerleave = (e) => {
			clearTimeout(pending);
			if (e.pointerType === "mouse" && innerWidth > 950)
				hide = setTimeout(() => {
					if (
						!panel.matches(":hover") &&
						!panel.contains(document.activeElement)
					)
						toggle(false);
				}, 240);
		};
		panel.onpointerenter = () => clearTimeout(hide);
		btn.onpointerdown = () => {
			clearTimeout(pending);
			clearTimeout(hide);
		};
		panel.onpointerleave = (e) => {
			if (
				e.pointerType === "mouse" &&
				innerWidth > 950 &&
				!panel.contains(document.activeElement) &&
				e.relatedTarget !== btn
			)
				toggle(false);
		};
		btn.onkeydown = (e) => {
			if (
				["ArrowDown", "ArrowRight", "Tab"].includes(e.key) &&
				!e.shiftKey &&
				(e.key !== "Tab" || !panel.hidden)
			) {
				e.preventDefault();
				if (panel.hidden) toggle(true);
				panel.querySelector("a").focus();
			}
		};
		panel.onkeydown = (e) => {
			const links = [...panel.querySelectorAll("a")],
				i = links.indexOf(document.activeElement);
			if (e.key.startsWith("Arrow")) {
				e.preventDefault();
				links[
					(i +
						(["ArrowUp", "ArrowLeft"].includes(e.key) ? -1 : 1) +
						links.length) %
						links.length
				].focus();
			}
			if (
				e.key === "Tab" &&
				((e.shiftKey && i === 0) || (!e.shiftKey && i === links.length - 1))
			) {
				e.preventDefault();
				toggle(false);
				(e.shiftKey ? btn : bar.querySelector("a")).focus();
			}
		};
		if (window.prebuilding) {
			update();
			return;
		}
		if (document.body.classList.contains("radar-page")) refresh();
		if (!timer) {
			timer = setInterval(() => {
				if (
					document.getElementById("hubPage") ||
					document.body.classList.contains("radar-page") ||
					!document.getElementById("uaPanel")?.hidden
				)
					refresh();
			}, 60000);
			document.addEventListener("visibilitychange", () => {
				if (!document.hidden) refresh();
			});
		}
		if (document.getElementById("hubPage")) {
			update();
			refresh();
		}
	}
	function close(e) {
		const panel = document.getElementById("uaPanel"),
			btn = document.getElementById("uaToggle");
		if (
			!panel ||
			panel.hidden ||
			(e.key !== "Escape" &&
				(panel.contains(e.target) || btn.contains(e.target)))
		)
			return;
		panel.hidden = true;
		btn.setAttribute("aria-expanded", "false");
		if (e.key === "Escape") {
			e.stopPropagation();
			btn.focus();
		}
	}
	document.addEventListener(
		"keydown",
		(e) => {
			if (e.key === "Escape") close(e);
		},
		true,
	);
	for (const type of ["pointerdown", "focusin"])
		document.addEventListener(type, close);
	document.addEventListener("change", (e) => {
		if (e.target.id === "uaRegion") go(path(e.target.value));
	});
	return { mount, label, name };
})();
