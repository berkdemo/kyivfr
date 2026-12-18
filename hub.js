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
	const date = () =>
		new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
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
		r?.alert_active && (age(r.updated_at || t.updated_at) < 15);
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
			t && age(t.updated_at) < 15
				? Object.values(t.regions).filter(live).length
				: null;
		return (
			'<div class="national">' +
			cell(
				path("", "power"),
				l("Scheduled Outages", "Графіки відключень", "Planlı kesintiler"),
				p && age(p.updated_at) < 1440 ? mode(p.national_status) : "—",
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
	function power(s) {
		const row = p?.regions[s];
		if (!row)
			return l(
				"No schedule published",
				"Графік не опубліковано",
				"Takvim yayımlanmadı",
			);
		const head =
			'<a href="' +
			safe(row.source_url) +
			'">' +
			esc(row.operator) +
			" ↗</a> · " +
			mode(row.mode) +
			stamp(row.updated_at, 120);
		if ((row.date !== date()) || row.mode !== "scheduled")
			return (
				head +
				"<p>" +
				l(
					"Check the operator for today’s schedule.",
					"Уточніть графік на сьогодні в оператора.",
					"Bugünkü takvim için dağıtım şirketine bakın.",
				) +
				"</p>"
			);
		const opts = Object.keys(row.queues).sort();
		if (!opts.length) return head;
		let q;
		try {
			q = localStorage.getItem("kf-queue-" + s);
		} catch {}
		if (!opts.includes(q)) q = opts[0];
		const slots = row.queues[q],
			blocks = [];
		const [h, m] = new Date()
			.toLocaleTimeString("en-GB", {
				hour: "2-digit",
				minute: "2-digit",
				timeZone: "Europe/Kyiv",
			})
			.split(":")
			.map(Number);
		const minute = h * 60 + m;
		const colors = {
			on: l("On", "Є світло", "Elektrik var"),
			off: l("Outage", "Відключення", "Kesinti"),
			possible: l("Possible", "Можливо", "Olası"),
		};
		for (const x of slots)
			if (x.state === "off") {
				if (blocks.at(-1)?.end === x.start) blocks.at(-1).end = x.end;
				else blocks.push({ ...x });
			}
		const wait = blocks
			.map(
				(x) =>
					Number(x.start.slice(0, 2)) * 60 + Number(x.start.slice(3)) - minute,
			)
			.find((x) => x > 0);
		return (
			head +
			"<label>" +
			l("Group", "Група", "Grup") +
			' <select id="uaQueue">' +
			opts
				.map(
					(x) =>
						"<option " +
						(x === q ? "selected" : "") +
						">" +
						esc(x) +
						"</option>",
				)
				.join("") +
			'</select></label><div class="gridtime"><strong style="left:' +
			minute / 14.4 +
			'%">' +
			l("Now", "Зараз", "Şimdi") +
			"</strong>" +
			slots
				.map(
					(x) =>
						'<i class="' +
						x.state +
						'" title="' +
						x.start +
						"–" +
						x.end +
						" " +
						colors[x.state] +
						'"></i>',
				)
				.join("") +
			'</div><div class="hours"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div>' +
			Object.entries(colors)
				.map(([k, v]) => '<i class="key ' + k + '"></i>' + v + " ")
				.join("") +
			"<p>" +
			colors.off +
			" · " +
			(blocks.map((x) => x.start + "–" + x.end).join(", ") || "—") +
			"</p>" +
			(wait
				? l("Next outage in", "До відключення", "Sonraki kesintiye") +
					" " +
					Math.floor(wait / 60) +
					" " +
					l("h", "год", "sa") +
					" " +
					(wait % 60) +
					" " +
					l("min", "хв", "dk")
				: "")
		);
	}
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
			r = p?.regions[s],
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
		const view = new URLSearchParams(location.search).get("view");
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
				view === "power"
					? box(
							"power",
							Object.entries(p?.regions || {})
								.map(
									([k, x]) =>
										'<p><a href="' +
										path(k) +
										'">' +
										name(k) +
										" → " +
										mode(x.mode) +
										"</a>" +
										stamp(x.updated_at, 120) +
										"</p>",
								)
								.join("") || missing(),
							p,
						)
					: view === "fuel" ? box("economy",economy("",true),u) : view === "economy"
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
				: a && (age(at) < 15)
					? l("Alert lifted", "Відбій", "Alarm sona erdi")
					: missing()) +
			" ↗</a> · " +
			mode(r?.mode) +
			(a && (age(at) < 15)
				? "<p>" + esc(lang === "uk" ? a.summary_ua : a.summary_en) + "</p>"
				: "") +
			stamp(at, 15) +
			'</div><div class="hubgrid">' +
			box("power", power(s), p) +
			box("economy", economy(s), u) +
			"</div>" +
			box("pulse", stories(s, 30), u)
		);
	}
	function update() {
		const host = document.getElementById("hubPage"),
			panel = document.getElementById("uaPanel");
		if (host) {
			const focus = host.contains(document.activeElement)
				? document.activeElement.id
				: null;
			host.innerHTML = page(current);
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
					const r = await fetch("/data/" + k + ".json", {
						cache: "no-cache",
						signal: AbortSignal.timeout(9000),
					});
					if (!r.ok) return;
					const x = await r.json();
					if (x?.regions && !x.demo && Number.isFinite(Date.parse(x.updated_at))) return x;
				} catch {}
			}),
		);
		t = results[0] || t;
		p = results[1] || p;
		u = results[2] || u;
		await rates;
		loading = false;
		update();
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
		if (e.target.id === "uaQueue") {
			try {
				localStorage.setItem("kf-queue-" + current, e.target.value);
			} catch {}
			e.target.blur();
			update();
			document.getElementById("uaQueue").focus({ preventScroll: true });
		}
	});
	return { mount, label, name };
})();
