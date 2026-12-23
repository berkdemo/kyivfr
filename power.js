// Power Monitor: outage map, region schedule and 24-hour timeline.
// Renders only what data/power.json publishes. A missing or outdated row is
// shown as "No data" and never as "power on".
window.powerUI = (() => {
	const T = {
		crumb: [
			"Ukraine / Energy / Power monitor",
			"Україна / Енергетика / Монітор світла",
			"Ukrayna / Enerji / Elektrik monitörü",
		],
		title: [
			"Power outage schedules",
			"Графіки відключень світла",
			"Elektrik kesinti takvimi",
		],
		kyiv: ["Kyiv time", "за київським часом", "Kıyiv saati"],
		kyivShort: ["Kyiv", "Київ", "Kıyiv"],
		search: [
			"Search your city or oblast…",
			"Знайдіть місто або область…",
			"Şehir veya oblast ara…",
		],
		saved: ["Saved", "Збережені", "Kaydedilenler"],
		map: ["Map", "Карта", "Harita"],
		list: ["All regions", "Усі регіони", "Tüm bölgeler"],
		myRegion: ["My region", "Мій регіон", "Bölgem"],
		selRegion: ["Select region", "Оберіть регіон", "Bölge seç"],
		selGroup: ["Select group", "Оберіть групу", "Grup seç"],
		open: ["View schedule →", "Дивитись графік →", "Takvimi gör →"],
		recent: ["Recent updates", "Останні оновлення", "Son güncellemeler"],
		noRecent: [
			"No schedules published yet",
			"Графіки ще не опубліковано",
			"Henüz takvim yayımlanmadı",
		],
		lNormal: ["Normal", "Без обмежень", "Normal"],
		lSched: ["Scheduled", "Планові", "Planlı"],
		lEmerg: ["Emergency", "Аварійні", "Acil"],
		lNone: ["No data", "Немає даних", "Veri yok"],
		policy: [
			"Schedules come from Ukrenergo and regional operators. A region without a published schedule is shown as No data, never as power on.",
			"Графіки беруться від Укренерго та обленерго. Регіон без опублікованого графіка позначається як «Немає даних», а не як «світло є».",
			"Takvimler Ukrenergo ve bölgesel şirketlerden alınır. Takvimi yayımlanmamış bölge “Veri yok” görünür, asla “elektrik var” görünmez.",
		],
		mapFail: [
			"The map could not be loaded. Use the list.",
			"Карту не вдалося завантажити. Скористайтеся списком.",
			"Harita yüklenemedi. Listeyi kullanın.",
		],
		loadMap: ["Loading map…", "Завантаження карти…", "Harita yükleniyor…"],
		noMatch: ["Nothing found", "Нічого не знайдено", "Sonuç bulunamadı"],
		noSaved: [
			"No saved regions yet. Open a region and press ☆ Save.",
			"Збережених регіонів ще немає. Відкрийте регіон і натисніть ☆.",
			"Henüz kayıtlı bölge yok. Bir bölge açıp ☆ Kaydet’e basın.",
		],
		save: ["Save", "Зберегти", "Kaydet"],
		isSaved: ["Saved", "Збережено", "Kaydedildi"],
		share: ["Share", "Поділитись", "Paylaş"],
		copied: [
			"Link copied",
			"Посилання скопійовано",
			"Bağlantı kopyalandı",
		],
		cal: ["Calendar", "Календар", "Takvim"],
		monitor: ["Power monitor", "Монітор світла", "Elektrik monitörü"],
		rightNow: ["right now", "зараз", "şu an"],
		official: ["Official source ↗", "Офіційне джерело ↗", "Resmî kaynak ↗"],
		group: [
			"Your outage group",
			"Ваша група відключень",
			"Kesinti grubunuz",
		],
		today: ["Today", "Сьогодні", "Bugün"],
		tomorrow: ["Tomorrow", "Завтра", "Yarın"],
		tCur: ["Current status", "Зараз", "Şu anki durum"],
		tNext: ["Next outage", "Наступне відключення", "Sonraki kesinti"],
		tTotal: ["Total outage", "Загалом без світла", "Toplam kesinti"],
		tDate: ["Date", "Дата", "Tarih"],
		tFirst: ["First outage", "Перше відключення", "İlk kesinti"],
		sOn: ["Power on", "Світло є", "Elektrik var"],
		sOff: ["Outage", "Світла немає", "Kesinti"],
		sPoss: ["Possible outage", "Можливе відключення", "Olası kesinti"],
		none: ["None", "Немає", "Yok"],
		noneToday: ["None today", "Сьогодні немає", "Bugün yok"],
		allDay: ["all day", "увесь день", "gün boyu"],
		now: ["Now", "Зараз", "Şimdi"],
		h: ["h", "год", "sa"],
		min: ["min", "хв", "dk"],
		intervals: [
			"Outage intervals",
			"Інтервали відключень",
			"Kesinti aralıkları",
		],
		duration: ["Duration", "Тривалість", "Süre"],
		possible: ["Possible", "Можливо", "Olası"],
		noOut: [
			"No outages in this schedule.",
			"У цьому графіку відключень немає.",
			"Bu takvimde kesinti yok.",
		],
		best: [
			"Best time to charge",
			"Найкращий час для заряджання",
			"Şarj için en uygun zaman",
		],
		compare: [
			"Compare all groups",
			"Порівняти всі групи",
			"Tüm grupları karşılaştır",
		],
		hideCompare: [
			"Hide comparison",
			"Сховати порівняння",
			"Karşılaştırmayı gizle",
		],
		hint: [
			"Hover or tap the bar for details",
			"Наведіть або торкніться смуги",
			"Ayrıntı için çubuğun üzerine gelin veya dokunun",
		],
		emergency: [
			"Emergency outages are in effect. The planned schedule below is no longer valid.",
			"Діють аварійні відключення. Плановий графік нижче недійсний.",
			"Acil kesintiler uygulanıyor. Aşağıdaki planlı takvim artık geçerli değil.",
		],
		normal: [
			"The operator reports no scheduled outages.",
			"Оператор не повідомляє про планові відключення.",
			"Operatör planlı kesinti bildirmiyor.",
		],
		notPub: [
			"Schedule not published yet",
			"Графік ще не опубліковано",
			"Takvim henüz yayımlanmadı",
		],
		notToday: [
			"No schedule is available for today. Check the operator.",
			"Графіка на сьогодні немає. Перевірте в оператора.",
			"Bugün için takvim yok. Dağıtım şirketine bakın.",
		],
		lastFor: [
			"Last published schedule is for",
			"Останній опублікований графік — на",
			"Son yayımlanan takvim:",
		],
		noGroups: [
			"Group schedules are not published. Check the operator.",
			"Графіки за групами не опубліковано. Перевірте в оператора.",
			"Grup takvimleri yayımlanmadı. Dağıtım şirketine bakın.",
		],
		occupied: [
			"No distribution-system operator publishes a civilian outage schedule for this occupied or frontline territory.",
			"Для цієї окупованої або прифронтової території оператор системи розподілу не публікує цивільний графік відключень.",
			"Bu işgal altındaki veya cephe bölgesinde dağıtım şirketi sivil kesinti takvimi yayımlamıyor.",
		],
		usesOblast: [
			"City schedule follows the oblast operator.",
			"Графік міста відповідає обласному оператору.",
			"Şehir takvimi oblast operatörünü izler.",
		],
		unpublished: [
			"The regional operator has not published a group schedule.",
			"Обласний оператор не опублікував графік за групами.",
			"Bölgesel operatör grup takvimi yayımlamadı.",
		],
		updated: ["Updated", "Оновлено", "Güncelleme"],
		allRegions: ["All regions", "Усі регіони", "Tüm bölgeler"],
		timeline: [
			"24-hour outage timeline",
			"24-годинна шкала відключень",
			"24 saatlik kesinti çizelgesi",
		],
		outageOf: ["Power outage", "Відключення світла", "Elektrik kesintisi"],
		group2: ["Group", "Група", "Grup"],
		ago: ["ago", "тому", "önce"],
		d: ["d", "дн.", "gün"],
	};
	const li = () => (lang === "uk" ? 1 : lang === "tr" ? 2 : 0);
	const t = (k) => T[k][li()];
	const STATUS = {
		normal: "lNormal",
		scheduled: "lSched",
		emergency: "lEmerg",
		none: "lNone",
	};
	const ui = { q: "", view: null, saved: false, compare: false, day: 0 };
	let ctx = null;
	let geo = null;
	let geoFailed = false;
	let tickTimer = null;
	let cur = null;

	// ---- time helpers (Kyiv local time) -----------------------------------
	const kyivMinutes = () => {
		const [h, m] = new Date()
			.toLocaleTimeString("en-GB", {
				hour: "2-digit",
				minute: "2-digit",
				hourCycle: "h23",
				timeZone: "Europe/Kyiv",
			})
			.split(":")
			.map(Number);
		return h * 60 + m;
	};
	const today = () =>
		new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Kyiv" });
	const addDay = (d, n) => {
		const x = new Date(d + "T12:00:00Z");
		x.setUTCDate(x.getUTCDate() + n);
		return x.toISOString().slice(0, 10);
	};
	const fmt = (m) =>
		String(Math.floor(m / 60)).padStart(2, "0") +
		":" +
		String(m % 60).padStart(2, "0");
	const dur = (m) => {
		const h = Math.floor(m / 60),
			r = m % 60;
		return (
			(h ? h + " " + t("h") : "") +
			(h && r ? " " : "") +
			(r || !h ? r + " " + t("min") : "")
		);
	};
	const offsetMinutes = (d) => {
		const part = new Intl.DateTimeFormat("en", {
			timeZone: "Europe/Kyiv",
			timeZoneName: "longOffset",
		})
			.formatToParts(new Date(d + "T12:00:00Z"))
			.find((x) => x.type === "timeZoneName")?.value;
		const m = /GMT([+-])(\d{1,2})(?::(\d{2}))?/.exec(part || "");
		return m
			? (m[1] === "-" ? -1 : 1) * (+m[2] * 60 + +(m[3] || 0))
			: 120;
	};

	// ---- schedule model ----------------------------------------------------
	const cells = (slots) =>
		slots.length === 48
			? slots.map((x) => x.state)
			: slots.flatMap((x) => [x.state, x.state]);
	const runs = (list, state) => {
		const out = [];
		list.forEach((st, i) => {
			if (st !== state) return;
			const last = out.at(-1);
			if (last && last.e === i * 30) last.e += 30;
			else out.push({ s: i * 30, e: i * 30 + 30 });
		});
		return out;
	};
	const model = (row, q) => {
		const list = cells(row.queues[q]);
		const off = runs(list, "off"),
			poss = runs(list, "possible"),
			on = runs(list, "on");
		const sum = (a) => a.reduce((n, x) => n + x.e - x.s, 0);
		return {
			list,
			off,
			poss,
			on,
			totalOff: sum(off),
			totalPoss: sum(poss),
		};
	};
	const CITY_FEED = {
		kyiv: "kyiv",
		dnipro: "dnipro",
		lviv: "lviv-oblast",
		lutsk: "volyn-oblast",
		uzhhorod: "zakarpattia-oblast",
		odesa: "odesa-oblast",
		kharkiv: "kharkiv-oblast",
		zaporizhzhia: "zaporizhzhia-oblast",
		"ivano-frankivsk": "ivano-frankivsk-oblast",
		vinnytsia: "vinnytsia-oblast",
		poltava: "poltava-oblast",
		mykolaiv: "mykolaiv-oblast",
		sumy: "sumy-oblast",
		chernihiv: "chernihiv-oblast",
		cherkasy: "cherkasy-oblast",
		chernivtsi: "chernivtsi-oblast",
		donetsk: "donetsk-oblast",
		kherson: "kherson-oblast",
		khmelnytskyi: "khmelnytskyi-oblast",
		kropyvnytskyi: "kirovohrad-oblast",
		luhansk: "luhansk-oblast",
		rivne: "rivne-oblast",
		ternopil: "ternopil-oblast",
		zhytomyr: "zhytomyr-oblast",
		mariupol: "donetsk-oblast",
		"kryvyi-rih": "dnipropetrovsk-oblast",
		kramatorsk: "donetsk-oblast",
		simferopol: "autonomous-republic-of-crimea",
		sevastopol: "autonomous-republic-of-crimea",
	};
	const ALIAS = {
		kyiv: ["kiev", "kyiv city"],
		lviv: ["lvov", "lwow"],
		odesa: ["odessa"],
		kharkiv: ["kharkov"],
		dnipro: ["dnipropetrovsk", "dnepr"],
		zaporizhzhia: ["zaporizhia", "zaporozhye"],
		"kryvyi-rih": ["krivoy rog", "kryvyi rig"],
		"ivano-frankivsk": ["ivano frankivsk"],
		kropyvnytskyi: ["kirovohrad", "kirovograd"],
		uzhhorod: ["uzhgorod"],
		lutsk: ["luck"],
		"autonomous-republic-of-crimea": ["crimea", "krym"],
	};
	const OCCUPIED = new Set([
		"donetsk",
		"donetsk-oblast",
		"mariupol",
		"kramatorsk",
		"luhansk",
		"luhansk-oblast",
		"kherson",
		"kherson-oblast",
		"autonomous-republic-of-crimea",
		"sevastopol",
		"simferopol",
	]);
	const feedKey = (s) => CITY_FEED[s] || s;
	const published = (s) => {
		const regions = ctx.data()?.regions || {};
		return regions[s] || regions[feedKey(s)] || null;
	};
	const activeRow = (s) => {
		const row = published(s);
		if (!row) return null;
		const d = today();
		if (
			row.date === d ||
			row.date === addDay(d, -1) ||
			row.date === addDay(d, 1)
		)
			return row;
		return row;
	};
	const statusOf = (s) => {
		const row = activeRow(s);
		return row ? row.mode : "none";
	};
	const safeGet = (k) => {
		try {
			return localStorage.getItem(k);
		} catch {
			return null;
		}
	};
	const safeSet = (k, v) => {
		try {
			localStorage.setItem(k, v);
		} catch {}
	};
	const savedList = () => {
		try {
			const x = JSON.parse(safeGet("kf-power-saved") || "[]");
			return Array.isArray(x) ? x.filter((k) => k in uaRegions) : [];
		} catch {
			return [];
		}
	};
	const areas = () => [
		"kyiv",
		"dnipro",
		...ctx.keys.filter((k) => k.endsWith("-oblast")),
		"autonomous-republic-of-crimea",
		"sevastopol",
	];
	const cities = () =>
		ctx.keys.filter(
			(k) =>
				!k.endsWith("-oblast") &&
				k !== "kyiv" &&
				k !== "dnipro" &&
				k !== "autonomous-republic-of-crimea" &&
				k !== "sevastopol",
		);
	const picker = () => [...areas(), ...cities()];
	const sortedQueues = (row) =>
		Object.keys(row.queues).sort((a, b) => parseFloat(a) - parseFloat(b));
	const pickGroup = (s, row) => {
		const opts = sortedQueues(row);
		const want =
			new URLSearchParams(location.search).get("group") ||
			safeGet("kf-queue-" + s);
		return opts.includes(want) ? want : opts[0];
	};
	const regionUrl = (s, q) =>
		ctx.path(s) + (q ? "&group=" + encodeURIComponent(q) : "");

	// ---- index: map + list ---------------------------------------------------
	const keyOf = (f) => {
		const n = f.properties.name_en;
		return n === "Kyiv City"
			? "kyiv"
			: n.toLowerCase().replaceAll(" ", "-");
	};
	const polys = (f) =>
		f.geometry.type === "Polygon"
			? [f.geometry.coordinates]
			: f.geometry.coordinates;
	const project = (g) => {
		const kx = Math.cos((48.5 * Math.PI) / 180);
		const pt = ([lon, lat]) => [lon * kx, -lat];
		let x0 = 1e9,
			x1 = -1e9,
			y0 = 1e9,
			y1 = -1e9;
		for (const f of g.features)
			for (const poly of polys(f))
				for (const ring of poly)
					for (const c of ring) {
						const [x, y] = pt(c);
						x0 = Math.min(x0, x);
						x1 = Math.max(x1, x);
						y0 = Math.min(y0, y);
						y1 = Math.max(y1, y);
					}
		const W = 1000,
			k = W / (x1 - x0),
			H = Math.round((y1 - y0) * k);
		const xy = (c) => {
			const [x, y] = pt(c);
			return [(x - x0) * k, (y - y0) * k];
		};
		const items = g.features.map((f) => {
			let d = "";
			for (const poly of polys(f))
				for (const ring of poly) {
					let prev = null;
					const pts = [];
					for (const c of ring) {
						const p = xy(c);
						if (
							!prev ||
							Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 0.4
						) {
							pts.push(p[0].toFixed(1) + " " + p[1].toFixed(1));
							prev = p;
						}
					}
					if (pts.length > 2) d += "M" + pts.join("L") + "Z";
				}
			const [cx, cy] = xy([f.properties.lon, f.properties.lat]);
			return { k: keyOf(f), d, cx, cy, en: f.properties.name_en };
		});
		return { items, W, H };
	};
	const shortName = (k) => {
		if (k === "autonomous-republic-of-crimea")
			return lang === "uk" ? "Крим" : lang === "tr" ? "Kırım" : "Crimea";
		return ctx
			.name(k)
			.replace(/ Oblast$| область$| Bölgesi$/i, "");
	};
	const matches = (k) => {
		const q = ui.q.trim().toLowerCase();
		if (!q) return true;
		const names = [
			...(uaRegions[k] || []),
			...(ALIAS[k] || []),
			feedKey(k),
			ctx.name(feedKey(k)),
		];
		return names.some((n) => String(n).toLowerCase().includes(q));
	};
	const mapHTML = () => {
		if (geoFailed) return '<p class="pm-load">' + t("mapFail") + "</p>";
		if (!geo) return '<p class="pm-load">' + t("loadMap") + "</p>";
		const saved = savedList();
		const q = ui.q.trim();
		const paths = geo.items
			.filter((x) => x.k in uaRegions)
			.sort((a, b) => (a.k === "kyiv") - (b.k === "kyiv"));
		const body = paths
			.map((x) => {
				const st = statusOf(x.k);
				const cls =
					"pm-reg s-" +
					st +
					(saved.includes(x.k) ? " is-saved" : "") +
					(q && !matches(x.k) ? " is-dim" : "");
				return (
					'<path class="' +
					cls +
					'" data-k="' +
					x.k +
					'"' +
					(x.k === "kyiv" ? "" : ' tabindex="0" role="link"') +
					' aria-label="' +
					esc(ctx.name(x.k) + " · " + t(STATUS[st])) +
					'" d="' +
					x.d +
					'"/>'
				);
			})
			.join("");
		const labels = paths
			.filter((x) => x.k !== "kyiv" && x.k !== "sevastopol")
			.map(
				(x) =>
					'<text class="pm-lab' +
					(q && !matches(x.k) ? " is-dim" : "") +
					'" x="' +
					x.cx.toFixed(0) +
					'" y="' +
					x.cy.toFixed(0) +
					'">' +
					esc(shortName(x.k)) +
					"</text>",
			)
			.join("");
		const kyiv = paths.find((x) => x.k === "kyiv");
		const kst = statusOf("kyiv");
		const pin = kyiv
			? '<circle class="pm-reg pm-pin s-' +
				kst +
				(saved.includes("kyiv") ? " is-saved" : "") +
				(q && !matches("kyiv") ? " is-dim" : "") +
				'" data-k="kyiv" tabindex="0" role="link" aria-label="' +
				esc(ctx.name("kyiv") + " · " + t(STATUS[kst])) +
				'" cx="' +
				kyiv.cx.toFixed(0) +
				'" cy="' +
				kyiv.cy.toFixed(0) +
				'" r="6"/>'
			: "";
		const hit = kyiv
			? '<circle class="pm-hit" data-k="kyiv" cx="' +
				kyiv.cx.toFixed(0) +
				'" cy="' +
				kyiv.cy.toFixed(0) +
				'" r="11"/>'
			: "";
		return (
			'<svg viewBox="0 0 ' +
			geo.W +
			" " +
			geo.H +
			'" role="group" aria-label="' +
			esc(t("title")) +
			'"><defs><pattern id="pmHatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="#c94949"/><rect width="3" height="7" fill="#8e1b2b"/></pattern></defs>' +
			body +
			labels +
			pin +
			hit +
			'</svg><p class="pm-attr" style="font:11px/1.4 Inter,Arial,sans-serif;color:#6b7280;margin:6px 0 0;text-align:right">Boundaries: <a href="https://data.humdata.org/dataset/cod-ab-ukr" target="_blank" rel="noopener noreferrer">OCHA</a> (<a href="https://creativecommons.org/licenses/by/3.0/igo/" target="_blank" rel="license noopener noreferrer">CC BY-IGO</a>), simplified</p><div class="pm-tip" id="pmTip" hidden></div>'
		);
	};
	const listHTML = () => {
		const saved = savedList();
		const q = ui.q.trim();
		let keys = q ? picker() : areas();
		keys = keys.filter(matches);
		if (ui.saved) keys = keys.filter((k) => saved.includes(k));
		if (!keys.length)
			return (
				'<p class="pm-load">' +
				(ui.saved && !saved.length ? t("noSaved") : t("noMatch")) +
				"</p>"
			);
		return (
			'<ul class="pm-list">' +
			keys
				.map((k) => {
					const st = statusOf(k);
					const row = published(k);
					const q2 = row ? pickGroupSilent(k, row) : "";
					return (
						'<li><a href="' +
						regionUrl(k, q2) +
						'"><i class="pm-dot s-' +
						st +
						'"></i><b>' +
						esc(ctx.name(k)) +
						"</b><span>" +
						t(STATUS[st]) +
						"</span>" +
						(saved.includes(k) ? '<em aria-hidden="true">★</em>' : "") +
						"</a></li>"
					);
				})
				.join("") +
			"</ul>"
		);
	};
	const pickGroupSilent = (s, row) => {
		const opts = sortedQueues(row);
		const want = safeGet("kf-queue-" + s);
		return opts.includes(want) ? want : "";
	};
	const bodyHTML = () => {
		const useMap = ui.view === "map" && !ui.saved;
		return useMap ? mapHTML() : listHTML();
	};
	const sideHTML = () => {
		const data = ctx.data();
		const last = safeGet("kf-power-region");
		const sel = last in uaRegions ? last : "";
		const opt = picker()
			.map(
				(k) =>
					'<option value="' +
					k +
					'"' +
					(k === sel ? " selected" : "") +
					">" +
					esc(ctx.name(k)) +
					"</option>",
			)
			.join("");
		const recent = Object.entries(data?.regions || {})
			.filter(([k, r]) => k in uaRegions && r?.updated_at)
			.sort((a, b) => b[1].updated_at.localeCompare(a[1].updated_at))
			.slice(0, 8);
		return (
			'<aside class="pm-side"><h3>' +
			t("myRegion") +
			'</h3><label class="sr" for="pmRegionSel">' +
			t("selRegion") +
			'</label><select id="pmRegionSel"><option value="">' +
			t("selRegion") +
			"</option>" +
			opt +
			'</select><label class="sr" for="pmGroupSel">' +
			t("selGroup") +
			'</label><select id="pmGroupSel"></select><a class="pm-go" id="pmGo" href="' +
			(sel ? regionUrl(sel) : ctx.path()) +
			'">' +
			t("open") +
			"</a><h3>" +
			t("recent") +
			"</h3>" +
			(recent.length
				? "<ul>" +
					recent
						.map(
							([k, r]) =>
								'<li><a href="' +
								regionUrl(k) +
								'">' +
								esc(ctx.name(k)) +
								"</a><small>" +
								clock(r.updated_at) +
								"</small></li>",
						)
						.join("") +
					"</ul>"
				: "<p>" + t("noRecent") + "</p>") +
			"</aside>"
		);
	};
	const legend = () =>
		'<ul class="pm-legend">' +
		["normal", "scheduled", "emergency", "none"]
			.map(
				(k) =>
					'<li><i class="pm-dot s-' +
					k +
					'"></i>' +
					t(STATUS[k]) +
					"</li>",
			)
			.join("") +
		"</ul>";

	function index(c) {
		ctx = c;
		if (!ui.view) ui.view = innerWidth <= 700 ? "list" : "map";
		const seg = (v, label) =>
			'<button type="button" data-pm-view="' +
			v +
			'" aria-pressed="' +
			(ui.view === v && !ui.saved) +
			'">' +
			label +
			"</button>";
		return (
			'<section class="pm" data-pm="index"><p class="pm-crumb">' +
			t("crumb") +
			'</p><div class="pm-head"><h2>' +
			t("title") +
			'</h2><span class="pm-clock"><span id="pmClock">' +
			fmt(kyivMinutes()) +
			"</span> " +
			t("kyiv") +
			'</span></div><div class="pm-tools"><label class="pm-search"><span class="sr">' +
			t("search") +
			'</span><input id="pmSearch" type="search" autocomplete="off" placeholder="' +
			esc(t("search")) +
			'" value="' +
			esc(ui.q) +
			'"></label><button type="button" id="pmSaved" aria-pressed="' +
			ui.saved +
			'">☆ ' +
			t("saved") +
			" (" +
			savedList().length +
			')</button><div class="pm-seg">' +
			seg("map", t("map")) +
			seg("list", t("list")) +
			'</div></div><div class="pm-main"><div class="pm-body" id="pmBody">' +
			bodyHTML() +
			"</div>" +
			sideHTML() +
			"</div>" +
			legend() +
			'<p class="pm-note">' +
			t("policy") +
			"</p></section>"
		);
	}

	function drawBody() {
		const box = document.getElementById("pmBody");
		if (!box) return;
		box.innerHTML = bodyHTML();
		const savedBtn = document.getElementById("pmSaved");
		if (savedBtn) {
			savedBtn.setAttribute("aria-pressed", String(ui.saved));
			savedBtn.textContent = "☆ " + t("saved") + " (" + savedList().length + ")";
		}
		for (const b of document.querySelectorAll("[data-pm-view]"))
			b.setAttribute(
				"aria-pressed",
				String(b.dataset.pmView === ui.view && !ui.saved),
			);
	}
	async function loadGeo() {
		if (geo || geoFailed) return;
		try {
			const r = await fetch("/data/geo/ukraine-oblasts.geojson", {
				signal: AbortSignal.timeout(12000),
			});
			if (!r.ok) throw new Error(String(r.status));
			geo = project(await r.json());
		} catch {
			geoFailed = true;
			ui.view = "list";
		}
		drawBody();
	}
	function fillGroups(root) {
		const regionSel = root.querySelector("#pmRegionSel"),
			groupSel = root.querySelector("#pmGroupSel"),
			go2 = root.querySelector("#pmGo");
		if (!regionSel) return;
		const s = regionSel.value;
		const row = s && published(s);
		const opts = row ? sortedQueues(row) : [];
		const want = safeGet("kf-queue-" + s);
		groupSel.disabled = !opts.length;
		groupSel.innerHTML = opts.length
			? opts
					.map(
						(q) =>
							'<option value="' +
							q +
							'"' +
							(q === want ? " selected" : "") +
							">" +
							t("group2") +
							" " +
							q +
							"</option>",
					)
					.join("")
			: "<option>—</option>";
		go2.href = s ? regionUrl(s, opts.length ? groupSel.value : "") : ctx.path();
	}
	function tooltip(e, root) {
		const tip = root.querySelector("#pmTip");
		const path = e.target.closest("[data-k]");
		if (!tip || !path || e.pointerType === "touch") {
			if (tip) tip.hidden = true;
			return;
		}
		const k = path.dataset.k;
		const row = published(k);
		const st = statusOf(k);
		tip.innerHTML =
			"<b>" +
			esc(ctx.name(k)) +
			"</b><span>" +
			t(STATUS[st]) +
			"</span>" +
			(row ? "<small>" + t("updated") + " " + clock(row.updated_at) + "</small>" : "");
		const box = tip.parentElement.getBoundingClientRect();
		tip.hidden = false;
		tip.style.left =
			Math.min(e.clientX - box.left + 14, box.width - tip.offsetWidth - 4) + "px";
		tip.style.top = Math.max(0, e.clientY - box.top - tip.offsetHeight - 10) + "px";
	}
	function bindIndex(root) {
		fillGroups(root);
		loadGeo();
		if (!window.prebuilding && matchMedia("(max-width:950px)").matches) {
			let seen = false;
			try {
				seen = sessionStorage.getItem("kf-power-opened") === "1";
			} catch {}
			const last = safeGet("kf-power-region");
			if (!seen && last in uaRegions && published(last)) {
				try {
					sessionStorage.setItem("kf-power-opened", "1");
				} catch {}
				go(
					location.origin +
						regionUrl(last, pickGroupSilent(last, published(last))),
				);
				return;
			}
		}
		root.addEventListener("input", (e) => {
			if (e.target.id !== "pmSearch") return;
			ui.q = e.target.value;
			if (ui.q.trim()) {
				ui.view = "list";
				ui.saved = false;
			}
			drawBody();
		});
		root.addEventListener("keydown", (e) => {
			if (e.target.id === "pmSearch" && e.key === "Enter") {
				const first = (ui.q.trim() ? picker() : areas()).find(matches);
				if (first) go(location.origin + regionUrl(first));
			}
			const reg = e.target.closest?.("path[data-k]");
			if (reg && (e.key === "Enter" || e.key === " ")) {
				e.preventDefault();
				go(location.origin + regionUrl(reg.dataset.k));
			}
		});
		root.addEventListener("change", (e) => {
			if (e.target.id === "pmRegionSel" || e.target.id === "pmGroupSel") {
				if (e.target.id === "pmGroupSel" && root.querySelector("#pmRegionSel").value)
					safeSet(
						"kf-queue-" + root.querySelector("#pmRegionSel").value,
						e.target.value,
					);
				fillGroups(root);
			}
		});
		root.addEventListener("click", (e) => {
			const v = e.target.closest("[data-pm-view]");
			if (v) {
				ui.view = v.dataset.pmView;
				ui.saved = false;
				drawBody();
				return;
			}
			if (e.target.closest("#pmSaved")) {
				ui.saved = !ui.saved;
				drawBody();
				return;
			}
			const reg = e.target.closest("[data-k]");
			if (reg) go(location.origin + regionUrl(reg.dataset.k));
		});
		root.addEventListener("pointermove", (e) => tooltip(e, root));
		root.addEventListener("pointerleave", () => {
			const tip = root.querySelector("#pmTip");
			if (tip) tip.hidden = true;
		});
	}

	// ---- region page -----------------------------------------------------------
	const nowIndex = (m) => Math.min(47, Math.floor(m / 30));
	const stateText = (st) => t({ on: "sOn", off: "sOff", possible: "sPoss" }[st]);
	const tilesHTML = () => {
		const { row, q, date } = cur;
		const isToday = date === today();
		const m = model(row, q);
		const total =
			dur(m.totalOff) + (m.totalPoss ? " · +" + dur(m.totalPoss) + " " + t("possible").toLowerCase() : "");
		if (row.mode === "emergency")
			return tile(t("tCur"), t("lEmerg"), "", "s-emergency") + tile(t("tNext"), "—", "") + tile(t("tTotal"), "—", "");
		if (!isToday) {
			const first = m.off[0];
			return (
				tile(t("tDate"), date, "") +
				tile(t("tFirst"), first ? fmt(first.s) + "–" + fmt(first.e) : t("none"), "") +
				tile(t("tTotal"), total, "")
			);
		}
		const now = kyivMinutes(),
			i = nowIndex(now),
			st = m.list[i];
		let end = i;
		while (end < 48 && m.list[end] === st) end++;
		const endMin = end * 30;
		const sub =
			st === "off"
				? lang === "uk"
					? "Світло з’явиться о " + fmt(endMin)
					: lang === "tr"
						? "Elektrik " + fmt(endMin) + "’de gelecek"
						: "Power returns at " + fmt(endMin)
				: endMin < 1440
					? lang === "uk"
						? "до " + fmt(endMin)
						: lang === "tr"
							? fmt(endMin) + " saatine kadar"
							: "until " + fmt(endMin)
					: m.totalOff || m.totalPoss
						? t("rightNow")
						: t("allDay");
		const nextBlock = m.off.find((x) => x.s > now);
		const wait = nextBlock ? nextBlock.s - now : 0;
		return (
			tile(t("tCur"), stateText(st), sub, "s-" + st) +
			tile(
				t("tNext"),
				nextBlock ? fmt(nextBlock.s) + "–" + fmt(nextBlock.e) : t("noneToday"),
				nextBlock
					? lang === "uk"
						? "через " + dur(wait)
						: lang === "tr"
							? dur(wait) + " sonra"
							: "in " + dur(wait)
					: "",
			) +
			tile(t("tTotal"), total, "")
		);
	};
	const tile = (label, value, sub, cls = "") =>
		'<div class="pm-tile ' +
		cls +
		'"><b>' +
		label +
		"</b><strong>" +
		value +
		"</strong><small>" +
		sub +
		"</small></div>";
	const tickLabels = () =>
		[0, 3, 6, 9, 12, 15, 18, 21, 24]
			.map(
				(h) =>
					'<span style="left:' +
					(h / 24) * 100 +
					'%">' +
					String(h).padStart(2, "0") +
					"</span>",
			)
			.join("");
	const barHTML = (list) =>
		list
			.map(
				(st, i) =>
					'<i class="c-' + st + '" data-i="' + i + '"></i>',
			)
			.join("");
	const compareHTML = () => {
		const { row, q, date } = cur;
		const nowPct = date === today() ? (kyivMinutes() / 1440) * 100 : -1;
		return (
			'<div class="pm-cmp" style="--now:' +
			nowPct +
			'%">' +
			sortedQueues(row)
				.map((g) => {
					const m = model(row, g);
					return (
						'<button type="button" class="pm-cmprow' +
						(g === q ? " is-sel" : "") +
						'" data-cq="' +
						g +
						'"><b>' +
						g +
						'</b><span class="pm-mini">' +
						barHTML(m.list) +
						"</span><small>" +
						dur(m.totalOff) +
						"</small></button>"
					);
				})
				.join("") +
			'<div class="pm-ticks">' +
			tickLabels() +
			"</div></div>"
		);
	};
	const bestHTML = (m, isToday) => {
		const from = isToday ? kyivMinutes() : 0;
		const best = m.on
			.map((x) => ({ s: Math.max(x.s, from), e: x.e }))
			.filter((x) => x.e > x.s)
			.sort((a, b) => b.e - b.s - (a.e - a.s))[0];
		return best
			? '<p class="pm-best"><b>' +
					t("best") +
					":</b> " +
					fmt(best.s) +
					"–" +
					fmt(best.e) +
					" · " +
					dur(best.e - best.s) +
					"</p>"
			: "";
	};
	const intervalsHTML = (m, isToday) => {
		const now = kyivMinutes();
		const all = [
			...m.off.map((x) => ({ ...x, st: "off" })),
			...m.poss.map((x) => ({ ...x, st: "possible" })),
		].sort((a, b) => a.s - b.s);
		return (
			"<h3>" +
			t("intervals") +
			"<span>" +
			t("duration") +
			"</span></h3>" +
			(all.length
				? '<ul class="pm-int">' +
					all
						.map(
							(x) =>
								'<li class="' +
								(isToday && x.e <= now ? "past " : "") +
								(isToday && x.s <= now && now < x.e ? "now" : "") +
								'"><i class="c-' +
								x.st +
								'"></i><b>' +
								fmt(x.s) +
								"–" +
								fmt(x.e) +
								"</b>" +
								(x.st === "possible" ? "<em>" + t("possible") + "</em>" : "") +
								"<span>" +
								dur(x.e - x.s) +
								"</span></li>",
						)
						.join("") +
					"</ul>"
				: "<p>" + t("noOut") + "</p>")
		);
	};
	const regionBody = () => {
		const { s, row0 } = cur;
		const date = addDay(today(), ui.day);
		const exact = row0 && row0.date === date ? row0 : null;
		const row =
			exact ||
			(ui.day === 0 && row0 && row0.date === addDay(today(), -1) ? row0 : null);
		cur.date = row ? row.date : date;
		cur.row = row;
		const tabs =
			'<div class="pm-tabs" role="tablist">' +
			[0, 1]
				.map(
					(d) =>
						'<button type="button" role="tab" data-day="' +
						d +
						'" aria-selected="' +
						(ui.day === d) +
						'">' +
						t(d ? "tomorrow" : "today") +
						"</button>",
				)
				.join("") +
			"</div>";
		if (!row) {
			const stale =
				row0 && ui.day === 0
					? "<p>" + t("lastFor") + " " + day(row0.date + "T12:00:00Z") + ".</p>"
					: "";
			const why = OCCUPIED.has(s)
				? t("occupied")
				: t(ui.day ? "notPub" : row0 ? "notToday" : "unpublished");
			return (
				tabs +
				'<div class="pm-empty"><b>' +
				why +
				"</b>" +
				stale +
				"</div>"
			);
		}
		const opts = sortedQueues(row);
		const banner =
			(row.date !== today() && ui.day === 0
				? '<p class="pm-banner">' +
					t("lastFor") +
					" " +
					day(row.date + "T12:00:00Z") +
					".</p>"
				: "") +
			(row.mode === "emergency"
				? '<p class="pm-banner is-emergency">' + t("emergency") + "</p>"
				: row.mode === "normal"
					? '<p class="pm-banner is-normal">' + t("normal") + "</p>"
					: "");
		if (!opts.length)
			return (
				tabs +
				banner +
				(row.mode === "scheduled"
					? '<div class="pm-empty"><b>' + t("noGroups") + "</b></div>"
					: "")
			);
		cur.q = opts.includes(cur.q) ? cur.q : pickGroup(s, row);
		const q = cur.q;
		const m = model(row, q);
		const isToday = ui.day === 0;
		const void_ = row.mode === "emergency" ? " pm-void" : "";
		const now = kyivMinutes();
		return (
			banner +
			"<h3>" +
			t("group") +
			'</h3><div class="pm-chips" role="group">' +
			opts
				.map(
					(g) =>
						'<button type="button" data-q="' +
						g +
						'" aria-pressed="' +
						(g === q) +
						'">' +
						g +
						"</button>",
				)
				.join("") +
			'</div><div class="pm-tiles" id="pmTiles">' +
			tilesHTML() +
			"</div>" +
			tabs +
			'<div class="pm-tl' +
			void_ +
			'"><div class="pm-bar" id="pmBar" tabindex="0" role="img" aria-label="' +
			esc(t("timeline") + " · " + t("group2") + " " + q) +
			'">' +
			barHTML(m.list) +
			"</div>" +
			(isToday ? nowMark(now) : "") +
			'<div class="pm-ticks">' +
			tickLabels() +
			'</div></div><p class="pm-read" id="pmRead" aria-live="polite">' +
			t("hint") +
			"</p>" +
			'<div class="pm-detail">' +
			(row.mode === "scheduled" ? bestHTML(m, isToday) : "<div></div>") +
			'<div class="pm-ints' +
			void_ +
			'">' +
			intervalsHTML(m, isToday) +
			"</div></div>" +
			'<button type="button" class="pm-cmpbtn" id="pmCmp" aria-expanded="' +
			ui.compare +
			'">' +
			(ui.compare ? t("hideCompare") : t("compare")) +
			"</button>" +
			(ui.compare ? compareHTML() : "")
		);
	};
	const stampHTML = (iso) => {
		const mins2 = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000));
		const ago =
			mins2 < 120
				? ""
				: " · " +
					(mins2 < 2880
						? Math.floor(mins2 / 60) + " " + t("h")
						: Math.floor(mins2 / 1440) + " " + t("d")) +
					" " +
					t("ago");
		return (
			"<small>" +
			t("updated") +
			" " +
			day(iso) +
			" · " +
			clock(iso) +
			" " +
			t("kyivShort") +
			ago +
			"</small>"
		);
	};
	const sourceHTML = (row) =>
		row
			? '<p class="pm-src"><a href="' +
				safe(row.source_url) +
				'" rel="noopener">' +
				esc(row.operator) +
				" ↗</a>" +
				stampHTML(row.updated_at) +
				"</p>"
			: "";

	function region(s, c) {
		ctx = c;
		const row0 = published(s);
		cur = { s, row0, q: null, date: today(), row: null };
		ui.day = 0;
		safeSet("kf-power-region", s);
		try {
			sessionStorage.setItem("kf-power-opened", "1");
		} catch {}
		const saved = savedList().includes(s);
		const mode = statusOf(s);
		return (
			'<section class="pm pm-region" data-pm="region"><div class="pm-rhead"><div class="pm-kicker-row"><p class="pm-kicker">' +
			t("monitor") +
			'</p><span class="pm-badge s-' +
			mode +
			'">' +
			t(STATUS[mode]) +
			'</span></div><h2 class="sr">' +
			esc(c.name(s)) +
			"</h2>" +
			(feedKey(s) !== s
				? '<p class="pm-op"><span class="pm-follow">' +
					t("usesOblast") +
					"</span></p>"
				: OCCUPIED.has(s)
					? '<p class="pm-op"><span class="pm-follow">' +
						t("occupied") +
						"</span></p>"
					: "") +
			'<div class="pm-actions"><button type="button" id="pmStar" aria-pressed="' +

			saved +
			'">' +
			(saved ? t("isSaved") : t("save")) +
			'</button><button type="button" id="pmShare">' +
			t("share") +
			'</button><button type="button" id="pmIcs">' +
			t("cal") +
			'</button></div></div><div id="pmRegionBody">' +
			regionBody() +
			"</div>" +
			sourceHTML(row0) +
			"</section>"
		);
	}
	const nowMark = (m) => {
		const pct = (m / 1440) * 100;
		const edge = pct >= 90 ? " is-end" : pct <= 10 ? " is-start" : "";
		return (
			'<b class="pm-now' +
			edge +
			'" id="pmNow" style="left:' +
			pct +
			'%"><span>' +
			t("now") +
			" " +
			fmt(m) +
			"</span></b>"
		);
	};
	function drawRegion() {
		const box = document.getElementById("pmRegionBody");
		if (box) box.innerHTML = regionBody();
	}
	function setGroup(q) {
		cur.q = q;
		safeSet("kf-queue-" + cur.s, q);
		const u = new URL(location.href);
		u.searchParams.set("group", q);
		history.replaceState(null, "", u);
		drawRegion();
	}
	function reading(e) {
		const bar = e.target.closest?.("#pmBar");
		const read = document.getElementById("pmRead");
		if (!bar || !read || !cur?.row) return;
		let i;
		if (e.type === "keydown") {
			const was = +bar.dataset.at || 0;
			if (e.key === "ArrowRight") i = Math.min(47, was + 1);
			else if (e.key === "ArrowLeft") i = Math.max(0, was - 1);
			else return;
			e.preventDefault();
		} else {
			const r = bar.getBoundingClientRect();
			i = Math.max(0, Math.min(47, Math.floor(((e.clientX - r.left) / r.width) * 48)));
		}
		bar.dataset.at = i;
		const m = model(cur.row, cur.q);
		const st = m.list[i];
		let a = i,
			b = i;
		while (a > 0 && m.list[a - 1] === st) a--;
		while (b < 47 && m.list[b + 1] === st) b++;
		read.textContent =
			fmt(a * 30) + "–" + fmt((b + 1) * 30) + " · " + stateText(st) + " · " + dur((b - a + 1) * 30);
		for (const c of bar.children) c.classList.toggle("hot", +c.dataset.i === i);
	}
	function ics() {
		const { s, row, q } = cur;
		if (!row || !q) return;
		const m = model(row, q);
		const off = offsetMinutes(row.date);
		const [y, mo, d] = row.date.split("-").map(Number);
		const stamp = (min) =>
			new Date(Date.UTC(y, mo - 1, d, 0, min - off))
				.toISOString()
				.replace(/[-:]|\.\d{3}/g, "");
		const events = m.off
			.map(
				(x) =>
					"BEGIN:VEVENT\r\nUID:" +
					s +
					"-" +
					q +
					"-" +
					row.date +
					"-" +
					x.s +
					"@kyivfrontline\r\nDTSTAMP:" +
					stamp(kyivMinutes()) +
					"\r\nDTSTART:" +
					stamp(x.s) +
					"\r\nDTEND:" +
					stamp(x.e) +
					"\r\nSUMMARY:" +
					T.outageOf[0] +
					" · " +
					T.group2[0] +
					" " +
					q +
					"\r\nDESCRIPTION:" +
					row.operator.replace(/[\r\n,;]/g, " ") +
					"\r\nEND:VEVENT",
			)
			.join("\r\n");
		const file = new Blob(
			["BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//The Kyiv Frontline//Power Monitor//EN\r\n" + events + "\r\nEND:VCALENDAR\r\n"],
			{ type: "text/calendar" },
		);
		const a = document.createElement("a");
		a.href = URL.createObjectURL(file);
		a.download = "outages-" + s + "-" + q + "-" + row.date + ".ics";
		a.click();
		setTimeout(() => URL.revokeObjectURL(a.href), 4000);
	}
	async function share(btn) {
		const u = new URL(location.href);
		if (cur.q) u.searchParams.set("group", cur.q);
		const title = ctx.name(cur.s) + " · " + t("title");
		try {
			if (navigator.share) {
				await navigator.share({ title, url: u.href });
				return;
			}
			await navigator.clipboard.writeText(u.href);
			const old = btn.textContent;
			btn.textContent = t("copied");
			setTimeout(() => {
				btn.textContent = old;
			}, 2000);
		} catch {}
	}
	function bindRegion(root) {
		root.addEventListener("click", (e) => {
			const q = e.target.closest("[data-q],[data-cq]");
			if (q) return setGroup(q.dataset.q || q.dataset.cq);
			const d = e.target.closest("[data-day]");
			if (d) {
				ui.day = +d.dataset.day;
				return drawRegion();
			}
			if (e.target.closest("#pmCmp")) {
				ui.compare = !ui.compare;
				return drawRegion();
			}
			const star = e.target.closest("#pmStar");
			if (star) {
				const list = savedList();
				const next = list.includes(cur.s)
					? list.filter((k) => k !== cur.s)
					: [...list, cur.s];
				safeSet("kf-power-saved", JSON.stringify(next));
				star.setAttribute("aria-pressed", String(next.includes(cur.s)));
				star.textContent = next.includes(cur.s) ? t("isSaved") : t("save");
				return;
			}
			const sh = e.target.closest("#pmShare");
			if (sh) return share(sh);
			if (e.target.closest("#pmIcs")) return ics();
			if (e.target.closest("#pmBar")) reading(e);
		});
		root.addEventListener("pointermove", reading);
		root.addEventListener("keydown", reading);
		root.addEventListener("focusin", (e) => {
			if (e.target.id === "pmBar") reading({ type: "focus", target: e.target, clientX: e.target.getBoundingClientRect().left });
		});
	}

	// ---- shared ---------------------------------------------------------------------
	function tick() {
		const root = document.querySelector(".pm");
		if (!root) {
			clearInterval(tickTimer);
			tickTimer = null;
			return;
		}
		const clockEl = document.getElementById("pmClock");
		if (clockEl) clockEl.textContent = fmt(kyivMinutes());
		const tiles = document.getElementById("pmTiles");
		if (tiles && cur?.row) tiles.innerHTML = tilesHTML();
		const now = document.getElementById("pmNow");
		if (now) {
			const m = kyivMinutes();
			const pct = (m / 1440) * 100;
			now.style.left = pct + "%";
			now.classList.toggle("is-end", pct >= 90);
			now.classList.toggle("is-start", pct <= 10);
			now.firstChild.textContent = t("now") + " " + fmt(m);
		}
	}
	function bind(host, c) {
		ctx = c;
		clearInterval(tickTimer);
		tickTimer = null;
		const root = host.querySelector(".pm");
		if (!root) return;
		if (root.dataset.pm === "index") bindIndex(root);
		else bindRegion(root);
		if (!window.prebuilding) tickTimer = setInterval(tick, 30000);
	}
	return { index, region, bind };
})();
