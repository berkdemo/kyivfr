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
	const cyrillic = /[\u0400-\u04FF]/;
	const headlineTitle = (h) => {
		if (!h) return "";
		if (lang === "uk") return h.title_ua || h.title_en || "";
		if (lang === "tr") {
			const trTitle = h.title_tr || "";
			if (trTitle && !cyrillic.test(trTitle)) return trTitle;
		}
		const en = h.title_en || "";
		if (en && !cyrillic.test(en)) return en;
		const raw = h.title || "";
		return raw && !cyrillic.test(raw) ? raw : "";
	};
	const age = (t) =>
		Math.max(0, Math.floor((Date.now() - Date.parse(t)) / 60000));
	const freshness = (t, limit) => {
		if (!t || !Number.isFinite(Date.parse(t)))
			return {
				state: "unavailable",
				label: l("Unavailable", "Немає даних", "Veri yok"),
			};
		const mins = age(t);
		const when =
			day(t) + " · " + clock(t) + " " + l("Kyiv", "Київ", "Kıyiv");
		if (mins > limit)
			return {
				state: "delayed",
				label:
					l("Delayed", "Затримка", "Gecikmeli") + " · " + when,
			};
		return {
			state: "current",
			label: l("Updated", "Оновлено", "Güncellendi") + " · " + when,
		};
	};
	const stamp = (t, limit) => {
		const info = freshness(t, limit);
		return t ? "<small>" + info.label + "</small>" : "";
	};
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
			.filter((h) => headlineTitle(h))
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
						esc(headlineTitle(h)) +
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
		const cell = (href, title, body, time, limit) => {
			const info = freshness(time, limit ?? 180);
			const delayed = time ? info.state !== "current" : true;
			return (
				'<a href="' +
				href +
				'" class="' +
				(delayed ? (time ? "is-delayed" : "is-unavailable") : "") +
				'"><b>' +
				title +
				"</b><span>" +
				body +
				"</span><small>" +
				(time ? info.label : l("Unavailable", "Немає даних", "Veri yok")) +
				"</small></a>"
			);
		};
		const count =
			t && age(t.updated_at) < 2
				? Object.values(t.regions).filter(live).length
				: null;
		return (
			'<div class="national">' +
			cell(
				path("", "power"),
				l("Scheduled Outages", "Графіки відключень", "Planlı kesintiler"),
				p && age(p.updated_at) < 1440 ? Object.keys(p.regions).length+" "+l("areas","регіонів","bölge") : l("Unavailable", "Немає даних", "Veri yok"),
				p?.updated_at,
				180,
			) +
			cell(
				"/radar",
				l("Air Alerts", "Повітряні тривоги", "Hava alarmları"),
				count === null ? l("Unavailable", "Немає даних", "Veri yok") : String(count),
				count === null ? null : t.updated_at,
				2,
			) +
			cell(
				path("", "economy"),
				l("Exchange Rates", "Курси валют", "Döviz kurları") + " · NBU",
				fx
					? '<span class="rates"><b>USD/UAH ' +
						value(fx.usd) +
						"</b><b>EUR/UAH " +
						value(fx.eur) +
						"</b></span>"
					: l("Unavailable", "Немає даних", "Veri yok"),
				fx?.updated_at,
				1440,
			) +
			cell(
				path("", "fuel"),
				l("Gas Station Prices", "Ціни на пальне", "Akaryakıt fiyatları") +
					" · ₴/L",
				fuel
					? '<span class="pumps"><b>A-95 ' +
						value(fuel.a95) +
						" · " +
						l("Diesel", "ДП", "Dizel") +
						" " +
						value(fuel.diesel) +
						"</b><b>LPG " +
						value(fuel.lpg) +
						"</b></span>"
					: l("Unavailable", "Немає даних", "Veri yok"),
				fuel?.updated_at,
				2880,
			) +
			"</div>"
		);
	}
	const money = (n) => (Number.isFinite(Number(n)) ? Number(n).toFixed(2) : "—");
	const kyivStamp = (iso) =>
		iso
			? day(iso) + " · " + clock(iso) + " " + l("Kyiv", "Київ", "Kıyiv")
			: "";
	function fuelQuote(s) {
		if (!u || u.demo) return null;
		const local = s ? u.regions[s]?.fuel_local_uah : null;
		if (local) return { ...local, place: name(s) };
		if (u.fuel_avg_uah) return { ...u.fuel_avg_uah, place: label() };
		const kyiv = u.regions["kyiv-oblast"]?.fuel_local_uah;
		return kyiv ? { ...kyiv, place: name("kyiv-oblast") } : null;
	}
	function tickerSequence() {
		const fx = officialFx(),
			bank = u && !u.demo ? u.fx?.privatbank : null,
			fuel = fuelQuote(current);
		const item = (kicker, body) =>
			'<a class="fx-item" href="' +
			path(current, "economy") +
			'"><span>' +
			kicker +
			"</span><b>" +
			body +
			"</b></a>";
		const bits = [
			item("NBU", "USD " + money(fx?.usd) + " · EUR " + money(fx?.eur)),
			item(
				"PrivatBank · " + l("Buy / Sell", "Купівля / Продаж", "Alış / Satış"),
				"USD " +
					(bank ? money(bank.usd_buy) + " / " + money(bank.usd_sell) : "—") +
					" · EUR " +
					(bank ? money(bank.eur_buy) + " / " + money(bank.eur_sell) : "—"),
			),
			item(
				(fuel?.place || label()) + " · UAH/L",
				"A-95+ " +
					money(fuel?.a95_plus) +
					" · A-95 " +
					money(fuel?.a95) +
					" · " +
					l("Diesel", "ДП", "Dizel") +
					" " +
					money(fuel?.diesel) +
					" · LPG " +
					money(fuel?.lpg),
			),
		];
		const when = fx?.updated_at || bank?.updated_at || fuel?.updated_at;
		if (when)
			bits.push(
				'<span class="fx-meta">NBU · PrivatBank · ' + kyivStamp(when) + "</span>",
			);
		return bits.join('<i class="fx-sep" aria-hidden="true"></i>');
	}
	function tickerMarkup() {
		const seq = tickerSequence();
		return (
			'<div class="fx-ticker-viewport"><div class="fx-ticker-track"><div class="fx-ticker-seq">' +
			seq +
			'</div><div class="fx-ticker-seq" aria-hidden="true">' +
			seq +
			"</div></div></div>"
		);
	}
	function fillTicker(host) {
		const seqs = host.querySelectorAll(".fx-ticker-seq");
		if (seqs.length < 2) return;
		const proto = seqs[0].innerHTML;
		let n = 0;
		while (seqs[0].scrollWidth < innerWidth && n++ < 6) {
			const extra =
				'<i class="fx-sep" aria-hidden="true"></i>' + proto;
			seqs[0].insertAdjacentHTML("beforeend", extra);
			seqs[1].insertAdjacentHTML("beforeend", extra);
		}
	}
	function ensureTicker() {
		const nav = document.querySelector("nav");
		if (!nav) return null;
		let host = document.getElementById("fxTicker");
		if (!host) {
			nav.insertAdjacentHTML(
				"afterend",
				'<aside class="fx-ticker" id="fxTicker" tabindex="0"></aside>',
			);
			host = document.getElementById("fxTicker");
		}
		return host;
	}
	function paintTicker() {
		const host = ensureTicker();
		if (!host) return;
		const html = tickerMarkup();
		host.setAttribute("aria-label", titles().economy);
		if (host.dataset.sig === html && host.querySelector(".fx-ticker-track"))
			return;
		host.dataset.sig = html;
		host.innerHTML = html;
		fillTicker(host);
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
			'<div class="fx-table" role="table"><div class="fx-tr fx-th" role="row"><span>UAH</span><span>NBU</span><span>PrivatBank · ' +
			l("Buy / Sell", "Купівля / Продаж", "Alış / Satış") +
			"</span></div>" +
			["usd", "eur"]
				.map(
					(k) =>
						'<div class="fx-tr" role="row"><span>' +
						k.toUpperCase() +
						"</span><span>" +
						(a ? a[k].toFixed(2) : "—") +
						"</span><span>" +
						(b
							? b[k + "_buy"].toFixed(2) + " / " + b[k + "_sell"].toFixed(2)
							: "—") +
						"</span></div>",
				)
				.join("") +
			"</div>"
		);
		const pumps = !f
			? ""
			: '<div class="fuel-block"><h4>' +
			(local ? name(s) : label()) +
			' · UAH/L</h4><div class="fuel-grid">' +
			["a95_plus", "a95", "diesel", "lpg"]
				.map(
					(k, i) =>
						"<div><span>" +
						["A-95+", "A-95", l("Diesel", "Дизель", "Dizel"), "LPG"][i] +
						"</span><b>" +
						f[k].toFixed(2) +
						"</b></div>",
				)
				.join("") +
			"</div></div>";
		const notes = [
			a ? "NBU " + kyivStamp(a.updated_at) : "",
			b ? "PrivatBank " + kyivStamp(b.updated_at) : "",
			f
				? (local ? name(s) : label()) + " · " + kyivStamp(f.updated_at)
				: "",
		].filter(Boolean);
		return (
			(fuelOnly ? "" : rates) +
			pumps +
			(notes.length ? '<p class="econ-src">' + notes.join(" · ") + "</p>" : "")
		);
	}
	function regionSelect(s) {
		return (
			'<label class="region-switch"><span class="sr-only">' +
			directory() +
			'</span><select id="uaRegion" aria-label="' +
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
			"</select></label>"
		);
	}
	function alertStrip(s) {
		const a = t?.regions[s],
			at = a?.updated_at || t?.updated_at,
			fresh = !!(a && age(at) < 2),
			active = live(a);
		const status = active
			? l("Air alert", "Тривога", "Hava alarmı")
			: fresh
				? l("All clear", "Відбій тривоги", "Alarm yok")
				: missing();
		const summary = fresh
			? esc(lang === "uk" ? a.summary_ua : a.summary_en)
			: "";
		return (
			'<a class="region-alert' +
			(active ? " is-active" : fresh ? " is-clear" : "") +
			'" href="/radar"><i class="alert-dot" aria-hidden="true"></i><b>' +
			status +
			"</b>" +
			(summary ? "<span>" + summary + "</span>" : "") +
			(at ? "<time>" + kyivStamp(at) + "</time>" : "") +
			"</a>"
		);
	}
	function regionMast(s) {
		return (
			'<div class="region-mast"><div class="region-mast-row"><a class="region-back" href="' +
			path() +
			'">← ' +
			directory() +
			'</a><h1 class="region-title">' +
			esc(name(s)) +
			"</h1>" +
			regionSelect(s) +
			"</div>" +
			alertStrip(s) +
			"</div>"
		);
	}
	function pulseSection(s) {
		const body = stories(s, 30);
		if (!body || body === missing()) return "";
		return (
			'<section class="hubbox" id="ua-pulse"><h2>' +
			titles().pulse +
			"</h2>" +
			body +
			"</section>"
		);
	}
	function page(s) {
		const box = (k, body) =>
			'<section class="hubbox" id="ua-' +
			k +
			'"><h2>' +
			titles()[k] +
			"</h2>" +
			body +
			"</section>";
		const view = new URLSearchParams(location.search).get("view");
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
							? pulseSection("")
							: "";
			return (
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
							'">' +
							name(k) +
							"</option>",
					)
					.join("") +
				"</select>" +
				strip() +
				content +
				dir
			);
		}
		return (
			regionMast(s) +
			powerUI.region(s, pmCtx) +
			box("economy", economy(s), u) +
			pulseSection(s)
		);
	}
	function update() {
		paintTicker();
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
	async function refresh() {
		if (loading || document.hidden || window.prebuilding) return;
		loading = true;
		const rates = refreshRates();
		const results = await Promise.all(
			["threats", "power", "ukraine-pulse"].map(async (k) => {
				try {
					const base = payload.config.regionalAlertsOnly && k !== 'ukraine-pulse' ? payload.config.radarApiBase : ''
     const r = await fetch(base+"/data/" + k + ".json", {
						cache: "no-cache",
						signal: AbortSignal.timeout(9000),
					});
					if (!r.ok) return;
					const x = await r.json();
					if (x?.regions && !x.demo && Number.isFinite(Date.parse(x.updated_at))) return x;
				} catch {}
			}),
		);
		t = results[0] || null;
		p = results[1] || p;
 if(p){
  const date=new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Kyiv"})
  p.regions=Object.fromEntries(Object.entries(p.regions).filter(([slug,r])=>Object.hasOwn(uaRegions,slug)&&r.date===date&&Object.keys(r.queues||{}).every(q=>/^\d{1,3}\.[12]$/.test(q)&&[24,48].includes(r.queues[q].length))))
  if(!Object.keys(p.regions).length)p=null
 }
		u = results[2] || u;
		loading = false;
		update();
		await rates;
	}
	function mount(s) {
		current = s || "";
		const nav = document.querySelector("nav"),
			bar = nav.querySelector("div");
		ensureTicker();
		document.getElementById("uaPanel")?.remove();
		bar.insertAdjacentHTML(
			"afterbegin",
			'<button id="uaToggle" aria-controls="uaPanel" aria-expanded="false">' +
				label() +
				" ▾</button>",
		);
		(document.getElementById("fxTicker") || nav).insertAdjacentHTML(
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
		update();
		refresh();
		if (!timer) {
			timer = setInterval(() => {
				if (!document.hidden) refresh();
			}, 60000);
			document.addEventListener("visibilitychange", () => {
				if (!document.hidden) refresh();
			});
			addEventListener("resize", () => {
				const host = document.getElementById("fxTicker");
				if (!host?.dataset.sig) return;
				host.innerHTML = host.dataset.sig;
				fillTicker(host);
			});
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
