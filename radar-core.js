const regionColors={full:'#dc2626',partial:'#d97706',safe:'#16a34a',occupied:'#475569',unknown:'#64748b'}
const statusText={full:'Air raid alert',partial:'Partial alert',safe:'No active alert',occupied:'Occupied / special status',unknown:'Unknown'}
const eventText={air_raid:'Air raid alert',artillery_shelling:'Artillery threat',urban_fights:'Urban combat',chemical:'Chemical threat',nuclear:'Nuclear threat',shahed:'Strike UAV',cruise_missile:'Cruise missile',ballistic:'Ballistic missile',kab:'Guided bomb',recon_uav:'Recon UAV'}
const radarIcons={shahed:'M12 1L23 20L12 16L1 20Z',cruise_missile:'M12 1L15 10L23 15V18L14 15L16 23L12 21L8 23L10 15L1 18V15L9 10Z',ballistic:'M12 1Q17 5 15 15L20 22L12 19L4 22L9 15Q7 5 12 1',kab:'M12 1Q20 7 14 16L18 22H6L10 16Q4 7 12 1',recon_uav:'M12 1L14 8L23 10V14L14 13V18L18 20V22H6V20L10 18V13L1 14V10L10 8Z'}
const radarCache=new Map()
function loadMapLibre(){
 if(globalThis.maplibregl?.Map)return Promise.resolve(globalThis.maplibregl)
 if(globalThis.__maplibreLoading)return globalThis.__maplibreLoading
 const prefix=location.protocol==="file:"?"":"/"
 const cssHref=prefix+"vendor/maplibre-gl.css"
 const hasCss=[...document.querySelectorAll('link[rel="stylesheet"]')].some(link=>(link.getAttribute("href")||"").includes("maplibre-gl.css"))
 if(!hasCss){
  const link=document.createElement("link")
  link.rel="stylesheet"
  link.href=cssHref
  document.head.append(link)
 }
 globalThis.__maplibreLoading=new Promise((resolve,reject)=>{
  const finish=()=>globalThis.maplibregl?.Map?resolve(globalThis.maplibregl):reject(Error("maplibregl unavailable"))
  const fail=()=>{
   globalThis.__maplibreLoading=null
   reject(Error("maplibre-gl.js failed"))
  }
  const existing=document.querySelector('script[src*="vendor/maplibre-gl.js"]')
  if(existing){
   if(globalThis.maplibregl?.Map)return finish()
   existing.addEventListener("load",finish,{once:true})
   existing.addEventListener("error",fail,{once:true})
   return
  }
  const script=document.createElement("script")
  script.src=prefix+"vendor/maplibre-gl.js"
  script.async=true
  script.onload=finish
  script.onerror=fail
  document.head.append(script)
 }).catch(error=>{
  globalThis.__maplibreLoading=null
  throw error
 })
 return globalThis.__maplibreLoading
}
async function radarFile(path){
 if(!radarCache.has(path))radarCache.set(path,fetch(path).then(r=>{if(!r.ok)throw Error(path);return r.json()}).catch(e=>{radarCache.delete(path);throw e}))
 return radarCache.get(path)
}
function elapsed(time){
 if(!time)return ''
 const s=Math.max(0,Math.floor((Date.now()-Date.parse(time))/1000))
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')
}
const keyName=x=>normalize(String(x||'').replace(/['’ʼ]/g,'').replace(/ район$/,''))
function fieldText(en, tr, uk) {
	return lang === "uk" ? uk : lang === "tr" ? tr : en;
}
function radarShell(full=false) {
	const l = fieldText;
	const dark = l("Dark Vector", "Koyu vektör", "Темна карта"),
		scheme = l("Tactical Scheme", "Taktik şema", "Тактична схема"),
		history = l("Target History", "Hedef geçmişi", "Історія цілей");
	const heading = full
		? ""
		: '<div class="home-radar-title"><h2>' +
			tr("Live Radar") +
			'</h2><a href="/radar">' +
			tr("Full screen radar") +
			" ↗</a></div>";
	return heading + `<section class="radar ${full ? "expanded" : "embedded"} fieldmap" aria-label="${tr("Live Radar")}">
 <div class="field-canvas" role="region" aria-label="${tr("Map of Ukraine")}"></div>
 <div class="tools"><div class="stylepick"><button type="button" data-styles aria-expanded="false" aria-controls="styleMenu"><svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg><span>${l("Map Style", "Harita stili", "Стиль карти")}</span><b></b><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></button>
 <div id="styleMenu" class="stylemenu" hidden role="listbox"><button type="button" role="option" data-basemap="dark">${dark}</button><button type="button" role="option" data-basemap="satellite">${tr("Satellite")}</button><button type="button" role="option" data-basemap="scheme">${scheme}</button></div>
 <select aria-label="${tr("Map style")}"><option value="dark">${dark}</option><option value="satellite">${tr("Satellite")}</option><option value="scheme">${scheme}</option></select></div>
 <button data-layers aria-expanded="false" aria-controls="fieldOptions"><svg viewBox="0 0 24 24"><path d="M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/></svg>${l("Layers", "Katmanlar", "Шари")}</button>
 <div id="fieldOptions" class="field-options" hidden><label><input type="checkbox" data-control>${l("Occupied / Frontline", "İşgal / Cephe", "Окупація / Фронт")}</label><label><input type="checkbox" data-history>${history}</label></div></div>
 <div class="zoomkeys"><button data-zoom="1" aria-label="${tr("Zoom in")}">+</button><button data-zoom="-1" aria-label="${tr("Zoom out")}">−</button><button data-reset aria-label="${tr("Reset view")}">⌖</button></div>
 <div class="mapnote" role="status" hidden></div>
 <p class="radar-note">${l("Approximate information from open sources. Not a substitute for official air raid alerts.", "Açık kaynaklardan yaklaşık bilgidir. Resmî hava alarmının yerine geçmez.", "Приблизна інформація з відкритих джерел. Не замінює офіційних сигналів повітряної тривоги.")}</p>
 <section class="archive" hidden><div class="replay"><b>${history}</b>${["24h", l("Yesterday", "Dün", "Вчора"), "3d", "7d"].map((k, i) => '<button data-period="' + i + '">' + k + "</button>").join("")}</div>
 <div class="transport"><button data-play aria-label="${l("Play / pause", "Oynat / duraklat", "Пуск / пауза")}">▶︎</button><output></output><button data-live>LIVE</button><button data-speed>10m/s</button></div>
 <div class="graph"><span></span><input type="range" min="0" max="10000" value="10000" aria-label="${history}"></div></section></section>`;
}
function startRadar(root, base) {
 if(!globalThis.maplibregl?.Map){
  let dispose=()=>{}
  let cancelled=false
  loadMapLibre().then(()=>{
   if(!cancelled&&root.isConnected)dispose=startRadar(root,base)||dispose
  }).catch(()=>{
   if(cancelled)return
   const notices=root.querySelector(".mapnote")
   if(!notices)return
   notices.textContent=fieldText("Map unavailable","Harita yok","Карта недоступна")
   notices.hidden=false
  })
  return ()=>{
   cancelled=true
   dispose()
  }
 }
 const embedded=root.classList.contains("embedded");
	const l = fieldText,
		q = (s) => root.querySelector(s),
		all = (s) => root.querySelectorAll(s);
	const abort = new AbortController(),
		on = (n, k, f) => n.addEventListener(k, f, { signal: abort.signal });
	const style = q("select"),
		layers = q("[data-layers]"),
		options = q(".field-options"),
		range = q(".graph input"),
		archive = q(".archive");
	const hour = 3600000,
		dayMs = 24 * hour,
		api = String(base || "").replace(/\/$/, "");
	const colors = {
		full: "#e4424c",
		partial: "#edb32a",
		safe: "#50bd9b",
		unknown: "#94a8bc",
	};
	const fmt = (ms) =>
		new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang, {
			timeZone: "Europe/Kyiv",
			day: "2-digit",
			month: "short",
			hour: "2-digit",
			minute: "2-digit",
			hourCycle: "h23",
		})
			.format(ms)
			.replace(",", "");
	let map,
		geo,
		areas,
		ready = false,
		revision = 0,
		occupation,
		occupiedError = false,
		mapError = "",
		popup,
		opened,
		history = [],
		reports = [],
		alertData,
		alertsAt = 0,
		contactsAt = 0,
		busy = false,
		period = 0,
		cursor = null,
		paces = [10, 30, 60, 120],
		pace = 0,
		play,
		from,
		to;
	const notices = q(".mapnote"),
		missing = l(
			"Alerts unavailable",
			"Alarm verisi yok",
			"Немає даних про тривоги",
		);
	const active = new Map(),
		towns = [],
		markers = new Map(),
		bins = [];
	const regional=payload.config.regionalAlertsOnly
 if(regional)q('[data-history]').closest('label').hidden=true
 function note() {
		const text = [
			mapError,
			!alertsAt
				? missing
				 : regional ? l("Regional alerts · uBilling","Bölgesel alarmlar · uBilling","Обласні тривоги · uBilling") + " · " + clock(alertsAt) + (contactsAt ? " · " + l("Estimated positions from public Telegram posts","Tahmini konumlar: herkese açık Telegram paylaşımları","Орієнтовні позиції з публічних дописів Telegram") : "") : !contactsAt
					? l("Reports unavailable", "Raporlar alınamadı", "Немає повідомлень")
					: "",
			occupiedError && q("[data-control]").checked ? tr("Unavailable") : "",
		]
			.filter(Boolean)
			.join(" · ");
		notices.textContent = text;
		notices.hidden = !text;
	}
	const box = q(".field-canvas");
	const viewKey = "kf-radar-view";
 let customView = false, syncing = false;
 function fit() {
  customView = false;
  try { localStorage.removeItem(viewKey); } catch {}
		const w = box.clientWidth,
			h = box.clientHeight;
		if (!map || !w || !h) return;
		const previousSync = syncing; syncing = true;
  map.fitBounds(
			[
				[21.95, 44.22],
				[40.4, 52.55],
			],
			{
				padding: {
					top: Math.min(66, h * 0.16),
					bottom: Math.min(46, h * 0.12),
					left: w < 700 ? 15 : 55,
					right: w < 700 ? 15 : 55,
				},
				duration: 0,
			},
		);
  syncing = previousSync;
 }
 function size() {
 if(embedded){map?.resize();return}
		root.style.setProperty(
			"--field-height",
			Math.max(1, innerHeight - root.getBoundingClientRect().top) + "px",
		);
		map?.resize();
	}
	size();
	const ro = new ResizeObserver(size);
	ro.observe(document.querySelector("header"));
	ro.observe(document.querySelector("nav"));
	on(window, "resize", () => {
		size();
  if (!customView) fit();
	});
	try {
		try {
			style.value = localStorage.getItem("kf-radar-basemap-v3") || "dark";
		} catch {}
		if (!style.value) style.value = "dark";
		map = new maplibregl.Map({
			container: box,
 scrollZoom:!embedded,
 cooperativeGestures:embedded,
			style: { version: 8, sources: {}, layers: [] },
			center: [31.1656, 48.3794],
			zoom: 5,
			minZoom: 3,
			maxZoom: 18,
			maxPitch: 0,
			dragRotate: false,
			touchPitch: false,
			attributionControl: false,
		});
	} catch {
		notices.textContent = l(
			"WebGL 2 is required for the map",
			"Harita için WebGL 2 gerekli",
			"Для карти потрібен WebGL 2",
		);
		notices.hidden = false;
		return () => {
			ro.disconnect();
			abort.abort();
		};
	}
	map.touchZoomRotate.disableRotation();
	map.addControl(
		new maplibregl.AttributionControl({
			customAttribution: [
				'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a>',
				'<a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">&copy; OpenMapTiles</a>',
				'<a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">&copy; OpenStreetMap contributors</a>',
				'Boundaries <a href="https://data.humdata.org/dataset/cod-ab-ukr" target="_blank" rel="noopener">OCHA</a> (CC BY-IGO)',
			],
		}),
	);
	function restoreView(raw) {
  try {
   const [x,y,z] = JSON.parse(raw);
   if (![x,y,z].every(Number.isFinite) || Math.abs(y)>85 || z<3 || z>18) return false;
   customView = true;
   map.jumpTo({center:[x,y],zoom:z});
   return true;
  } catch { return false; }
 }
 let savedView;
 try { savedView = localStorage.getItem(viewKey); } catch {}
 if (!restoreView(savedView)) fit();
 map.on("movestart", e => { if (!syncing && e.originalEvent?.type !== "resize") customView = true; });
 map.on("moveend", () => {
  if (!customView || syncing) return;
  try { localStorage.setItem(viewKey, JSON.stringify([...map.getCenter().toArray(),map.getZoom()])); } catch {}
 });
 on(window,"storage",e=>{
  syncing = true;
  try {
   if(e.key===viewKey && !restoreView(e.newValue)) fit();
   if(e.key==="kf-radar-basemap-v3" && ["satellite","dark","scheme"].includes(e.newValue)){
    style.value=e.newValue;
    styleLabel();
    applyStyle();
   }
  } finally { syncing=false; }
 });
 function marker(el, point, anchor = "center") {
		return new maplibregl.Marker({ element: el, anchor })
			.setLngLat(point)
			.addTo(map);
	}
	for (const [city, x, y] of [
		["Kyiv", 30.5234, 50.4501],
		["Lviv", 24.03, 49.84],
		["Kharkiv", 36.23, 49.99],
		["Dnipro", 35.05, 48.46],
		["Odesa", 30.7233, 46.4825],
	]) {
		const el = document.createElement("div");
		el.className = "town";
		el.textContent = city;
		towns.push(marker(el, [x, y], "left"));
	}
	const stamp = document.createElement("div");
	stamp.className = "stamp";
	stamp.innerHTML = "<b>KF</b>thekyivfrontline.com<time></time>";
	const badge = marker(stamp, [30.75, 44.86]);
	function labels() {
		const used = [];
		for (const m of towns) {
			const el = m.getElement(),
				pt = map.project(m.getLngLat()),
				width = el.offsetWidth;
			const left = pt.x + width > box.clientWidth ? pt.x - width + 7 : pt.x;
			el.style.marginLeft = left - pt.x + "px";
			const hide = map.getZoom() >= 6 || used.some(
				(r) =>
					Math.abs(pt.y - r.y) < 22 &&
					left < r.end + 5 &&
					left + width > r.x - 5,
			);
			el.style.visibility = hide ? "hidden" : "";
			if (!hide) used.push({ x: left, y: pt.y, end: left + width });
		}
		const pt = map.project(badge.getLngLat());
		stamp.style.marginTop =
			(box.clientWidth < 700 && map.getZoom() < 4.8 ? 30 : 0) + "px";
		stamp.hidden = used.some(
			(r) => Math.abs(pt.y - r.y) < 30 && r.end > pt.x - 84 && r.x < pt.x + 84,
		);
	}
	map.on("move", labels);
	labels();
	const collection = (features) => ({ type: "FeatureCollection", features });
	async function applyStyle() {
		const rev = ++revision,
			mode = style.value;
		let data = {
			version: 8,
			sources: {},
			layers: [
				{
					id: "paper",
					type: "background",
					paint: {
						"background-color": mode === "scheme" ? "#0b121c" : "#0d1520",
					},
				},
			],
		};
		mapError = "";
		if (mode === "dark") {
			try {
				const dark = await Promise.race([
					radarFile("https://tiles.openfreemap.org/styles/dark"),
					new Promise((_, reject) =>
						AbortSignal.timeout(6500).addEventListener("abort", reject, {
							once: true,
						}),
					),
				]);
				data.sources = structuredClone(dark.sources);
				const tone = {
					water: { "fill-color": "#0e2436", "fill-opacity": 1 },
					waterway: {
						"line-color": "#1c4c68",
						"line-width": 0.7,
						"line-opacity": 0.75,
					},
					landcover_wood: { "fill-color": "#162838", "fill-opacity": 0.55 },
					landuse_park: { "fill-color": "#162838", "fill-opacity": 0.4 },
					boundary_state: {
						"line-color": "#41566a",
						"line-opacity": 0.4,
						"line-width": 0.6,
						"line-dasharray": [2, 2],
					},
				};
				for (const layer of dark.layers) {
					if (layer.type === "symbol") continue;
					if (layer.id.startsWith("boundary_country") && layer.type === "line")
						data.layers.push({
							id: layer.id,
							type: "line",
							source: layer.source,
							"source-layer": layer["source-layer"],
							minzoom: layer.minzoom,
							maxzoom: layer.maxzoom,
							paint: {
								"line-color": "#7d8b99",
								"line-opacity": 0.5,
								"line-width": 0.85,
							},
						});
					else if (tone[layer.id]) {
						const next = {
							id: layer.id,
							type: layer.type,
							source: layer.source,
							paint: tone[layer.id],
						};
						if (layer["source-layer"])
							next["source-layer"] = layer["source-layer"];
						data.layers.push(next);
					}
				}
			} catch {
				if (rev === revision)
					mapError = l(
						"Vector tiles unavailable",
						"Vektör harita yok",
						"Векторна карта недоступна",
					);
			}
		} else if (mode === "satellite") {
			data.sources.imagery = {
				type: "raster",
				tiles: [
					"https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
				],
				tileSize: 256,
				attribution: "Imagery: Esri, Maxar, Earthstar Geographics, and the GIS User Community",
			};
			data.layers.push({ id: "imagery", type: "raster", source: "imagery" });
		}
		if (rev !== revision || abort.signal.aborted) return;
		ready = false;
		note();
		data.glyphs = "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf";
  data.sources.openmaptiles ??= {type:"vector",url:"https://tiles.openfreemap.org/planet"};
  map.setStyle(data, { diff: false });
	}
	function paint() {
		if (!ready || !geo) return;
		const sat = style.value === "satellite";
		map.getSource("districts").setData(
			collection(
				geo.map((f) => ({
					...f,
					properties: {
						uid: f.properties.uid,
						state: state(f.properties).status,
					},
				})),
			),
		);
		map.setPaintProperty("tint", "fill-opacity", [
			"match",
			["get", "state"],
			["full", "partial"],
			sat ? 0.6 : 0.78,
			sat ? 0 : 1,
		]);
		map.setPaintProperty("lines", "line-color", [
			"match",
			["get", "state"],
			"full",
			"#ef424d",
			"partial",
			"#edae1d",
			sat ? "#ffffff" : "#101925",
		]);
	}
	function hatch() {
		if (!ready) return;
		map.getSource("occupied").setData(occupation || collection([]));
		map.setLayoutProperty(
			"occupation",
			"visibility",
			q("[data-control]").checked ? "visible" : "none",
		);
	}
	map.on("style.load", () => {
		if (!geo || map.getSource("districts")) return;
		const source = (id, data) =>
			map.addSource(id, { type: "geojson", data, tolerance: 0.15 });
		const add = (id, type, source, paint) =>
			map.addLayer({ id, type, source, paint });
		source("districts", collection([]));
		source("occupied", collection([]));
		source("edge", border);
		add("tint", "fill", "districts", {
			"fill-color": [
				"match",
				["get", "state"],
				"full",
				"#b4242a",
				"partial",
				"#d49e14",
				"#1f2a38",
			],
			"fill-antialias": false,
		});
		const c = document.createElement("canvas");
		c.width = c.height = 12;
		const ctx = c.getContext("2d");
		ctx.fillStyle = "#b32a2940";
		ctx.fillRect(0, 0, 12, 12);
		ctx.strokeStyle = "#ff733788";
		ctx.lineWidth = 2;
		for (const i of [0, 12, 24]) {
			ctx.moveTo(i, 0);
			ctx.lineTo(i - 12, 12);
		}
		ctx.stroke();
		map.addImage("hatch", ctx.getImageData(0, 0, 12, 12));
		add("occupation", "fill", "occupied", { "fill-pattern": "hatch" });
		add("lines", "line", "districts", {
			"line-width": [
				"match",
				["get", "state"],
				["full", "partial"],
				1.05,
				0.35,
			],
			"line-opacity": 0.88,
		});
		add("national", "line", "edge", {
			"line-color": "#fff",
			"line-width": 2,
			"line-opacity": 1,
		});
		map.setLayoutProperty("national", "line-join", "round");
		map.addLayer({
   id:"settlements", type:"symbol", source:"openmaptiles", "source-layer":"place", minzoom:6,
   filter:["in","class","city","town","village","hamlet","suburb","neighbourhood","isolated_dwelling"],
   layout:{
    "text-field":["coalesce",["get","name:"+lang],["get",lang==="uk"?"name":"name:en"],["get","name"]],
    "text-font":["Noto Sans Regular"],
    "text-size":["match",["get","class"],"city",17,"town",15,12],
    "text-padding":4,
    "symbol-sort-key":["coalesce",["get","rank"],99]
   },
   paint:{"text-color":"#fff","text-halo-color":"#081831","text-halo-width":1.7}
  });
  ready = true;
  paint();
		hatch();
	});
	let border;
	Promise.all(
		["radar-adm2", "ukraine-oblasts"].map((k) =>
			radarFile("data/geo/" + k + ".geojson"),
		),
	)
		.then(([data, a]) => {
			if (abort.signal.aborted) return;
			border = data.features.find((f) => f.properties.uid === "border");
			geo = data.features.filter((f) => f !== border);
			areas = a.features.map((f) => f.properties);
			applyStyle();
			poll();
		})
		.catch(() => {
			mapError = tr("Unavailable");
			note();
		});
	on(q("[data-control]"), "change", async (e) => {
		hatch();
		if (!e.target.checked || occupation) {
			note();
			return;
		}
		try {
			const r = await fetch("https://deepstatemap.live/api/history/last", {
				signal: abort.signal,
			});
			const data = await r.json();
			const polygons = data.map.features.filter(
				(f) =>
					["Polygon", "MultiPolygon"].includes(f.geometry.type) &&
					/geoJSON\.(status\.occupied|territories\.(crimea|ordlo|tuzla))\s*$/.test(
						f.properties.name,
					),
			);
			if (!polygons.length) throw Error();
			occupation = collection(polygons.map((f) => ({ ...f, properties: {} })));
			const credit = document.createElement("a");
			credit.href = "https://deepstatemap.live/";
			credit.target = "_blank";
			credit.rel = "noopener";
			credit.textContent = "DeepState · " + fmt(data.id * 1000);
			credit.className = "front-source";
			options.append(credit);
			occupiedError = false;
			hatch();
		} catch {
			occupiedError = true;
		}
		note();
	});
	function state(p) {
		const r = alertData?.regions.find(
			(x) => String(x.uid) === String(p.oblastId),
		);
		if (!r || !alertsAt) return { status: "unknown" };
		const matches = (d) => d && keyName(d) === keyName(p.name_uk);
		const detail = r.alerts
			?.filter((x) => matches(x.district))
			.sort((a, b) => Date.parse(a.startedAt) - Date.parse(b.startedAt))[0];
		if (r.status === "full" || r.status === "safe") return r;
		if (r.status === "partial") {
			if (detail || r.raions?.some(matches))
				return {
					status: "partial",
					startedAt:
						detail?.startedAt || (!r.alerts?.length ? r.startedAt : null),
				};
			if (!r.raions?.length) return r;
		}
		return { status: "unknown" };
	}
	const title = (p) => p["name_" + lang] || p.name_en;
	function close() {
		popup?.remove();
		opened = null;
	}
	function pop(item, point, html, color) {
		close();
		const instance = new maplibregl.Popup({
			className: "report-window",
			offset: 12,
			closeOnClick: false,
			maxWidth: "275px",
		});
		popup = instance;
		opened = item;
		instance.setLngLat(point).setHTML(html).addTo(map);
		instance.getElement().style.setProperty("--status", color);
		instance.on("close", () => {
			if (popup === instance) {
				opened = null;
				popup = null;
			}
		});
	}
	function district(p, at) {
		const r = state(p),
			parent = areas.find((a) => a.uid === p.oblastId);
		const start =
			["full", "partial"].includes(r.status) &&
			Number.isFinite(Date.parse(r.startedAt))
				? r.startedAt
				: null;
		pop(
			{ p, at },
			at,
			"<small>" +
				esc(title(parent)) +
				"</small><h3>" +
				esc(title(p)) +
				"</h3><strong>" +
				(regional&&r.status==="full"?l("Alert in region","Bölgede alarm var","Тривога в регіоні"):regional&&r.status==="safe"?l("No regional alert reported","Bölgesel alarm bildirilmedi","Немає повідомлення про обласну тривогу"):tr(statusText[r.status])) +
				"</strong>" +
				(start
					? '<time data-since="' +
						esc(start) +
						'">' +
						elapsed(start) +
						"</time><small>" +
						fmt(Date.parse(start)) +
						" " +
						tr("Kyiv") +
						"</small>"
					: ""),
			colors[r.status],
		);
	}
	map.on("click", (e) => {
		if (!options.hidden || !styleMenu.hidden) {
			setLayers(false);
			closeStyleMenu();
			return;
		}
		const id =
			ready &&
			map.queryRenderedFeatures(e.point, { layers: ["tint"] })[0]?.properties
				.uid;
		const f = id && geo.find((x) => x.properties.uid === id);
		if (f) district(f.properties, e.lngLat);
		else close();
	});
	const ago = (iso) => {
		const m = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60000));
		return m < 1 ? l("just now", "az önce", "щойно") : l(m + " min ago", m + " dk önce", m + " хв тому");
	};
	function contact(x) {
		const urgent = ["ballistic", "cruise_missile", "kab"].includes(x.type);
		const dist = (p) => ((p.lon - x.lon) * 0.67) ** 2 + (p.lat - x.lat) ** 2;
		const feature =
			ready &&
			map.queryRenderedFeatures(map.project([x.lon, x.lat]), {
				layers: ["tint"],
			})[0];
		const district =
			feature && geo.find((f) => f.properties.uid === feature.properties.uid);
		const nearest =
			areas.find((a) => a.uid === district?.properties.oblastId) ||
			areas.reduce((p, a) => (dist(a) < dist(p) ? a : p));
		pop(
			{ id: x.id },
			[x.lon, x.lat],
			'<h3><i class="dot" style="background:' + (urgent ? colors.full : colors.partial) + '"></i>' +
				tr(eventText[x.type]) +
				"</h3><strong>" +
				tr("Reported heading") +
				" · " +
				(x.bearing == null ? "—" : x.bearing + "°") +
				"</strong><p>📍 ≈ " +
				esc(x.location || title(nearest)) +
				" <span>(" + l("approximate", "yaklaşık", "орієнтовно") + ")</span></p><p>🕐 " + l("first seen ", "ilk görüldü ", "вперше помічена ") + ago(x.firstSeenAt || x.reportedAt) + "</p><p>🔄 " + l("updated ", "güncellendi ", "оновлено ") + ago(x.reportedAt) + "</p><p hidden>" +
				esc(title(nearest)) +
				"</p><small>" +
				fmt(Date.parse(x.reportedAt)) +
				" " +
				tr("Kyiv") +
				" · " +
				esc((x.sources || [x.source || ""]).join(", ")) +
				(x.confirmations > 1 ? " · " + l(x.confirmations + " channels", x.confirmations + " kanal", x.confirmations + " канали") : " · " + l("single source", "tek kaynak", "одне джерело")) +
				"</small>",
			urgent ? colors.full : colors.partial,
		);
	}
	const valid = (x) =>
		x &&
		Object.hasOwn(radarIcons, x.type) &&
		typeof x.id === "string" &&
		(x.bearing == null || Number.isFinite(x.bearing)) &&
		!/^demo/i.test(x.id) &&
		Number.isFinite(x.lon) &&
		Number.isFinite(x.lat) &&
		x.lon >= 22 &&
		x.lon <= 41 &&
		x.lat >= 44 &&
		x.lat <= 53 &&
		Date.parse(x.reportedAt) <= Date.now() &&
		Date.parse(x.expiresAt) > Date.parse(x.reportedAt);
	const storage = "kf-radar-records-v1:" + api;
	if (api)
		try {
			history = JSON.parse(localStorage.getItem(storage) || "[]").filter(valid);
		} catch {
			history = [];
		}
	function renderContacts() {
		const when = cursor ?? Date.now();
		const list = (cursor == null ? reports : history).filter(
			(x) => Date.parse(x.reportedAt) <= when && Date.parse(x.expiresAt) > when,
		);
		const ids = new Set(list.map((x) => x.id));
		for (const [id, m] of markers)
			if (!ids.has(id)) {
				m.remove();
				markers.delete(id);
			}
		if (opened?.id && !ids.has(opened.id)) close();
		for (const x of list) {
			const signature = [x.lon, x.lat, x.bearing, x.type, x.reportedAt, x.confirmations].join(
				":",
			);
			if (markers.get(x.id)?.getElement().dataset.signature === signature)
				continue;
			markers.get(x.id)?.remove();
			const el = document.createElement("button");
			el.className = "contact";
			el.dataset.type = x.type;
			if (x.confirmations > 1) el.classList.add("confirmed");
			el.dataset.signature = signature;
			el.style.opacity = x.confirmations > 1 ? "1" : ".72";
			el.setAttribute("aria-label", tr(eventText[x.type]));
			el.innerHTML =
				'<svg viewBox="0 0 24 24" style="transform:rotate(' +
				(Number(x.bearing) || 0) +
				'deg)"><path d="' +
				radarIcons[x.type] +
				'"/></svg>';
			el.onclick = (e) => {
				e.stopPropagation();
				contact(x);
			};
			markers.set(x.id, marker(el, [x.lon, x.lat]));
		}
		if (!archive.hidden) {
			const count = history.length
				? lang === "en"
					? "Targets: " + list.length
					: list.length +
						" " +
						l(
							list.length === 1 ? "target" : "targets",
							"hedef",
							list.length === 1 ? "ціль" : "цілей",
						)
				: l("No history", "Geçmiş yok", "Немає історії");
			const parts = new Intl.DateTimeFormat("en-GB", {
				timeZone: "Europe/Kyiv",
				weekday: "short",
				day: "2-digit",
				month: "short",
				hour: "2-digit",
				minute: "2-digit",
				hourCycle: "h23",
			}).formatToParts(when);
			const bit = (type) => parts.find((p) => p.type === type)?.value || "";
			q("output").innerHTML =
				bit("weekday") +
				", " +
				bit("day") +
				" " +
				bit("month") +
				" at " +
				bit("hour") +
				":" +
				bit("minute") +
				"<small>" +
				count +
				"</small>";
			q("[data-live]").setAttribute(
				"aria-pressed",
				cursor == null && !!contactsAt,
			);
			range.value =
				cursor == null
					? 10000
					: Math.round((10000 * (cursor - from)) / (to - from));
			q(".graph span").style.left = Number(range.value) / 100 + "%";
		}
	}
	async function poll() {
		if (document.hidden || busy || !geo || !api) {
			note();
			return;
		}
		busy = true;
		const get = async (path) => {
			const r = await fetch(api + "/api/" + path, {
				cache: "no-store",
				signal: AbortSignal.any([abort.signal, AbortSignal.timeout(9500)]),
			});
			if (!r.ok) throw Error();
			const data = await r.json();
			if (
				data.demo ||
				!(Math.abs(Date.now() - Date.parse(data.updatedAt)) < 90000)
			)
				throw Error();
			return data;
		};
		const [a, b] = await Promise.all([
			get("alerts").catch(() => null),
			get("threats").catch(() => undefined),
		]);
		busy = false;
		if (abort.signal.aborted) return;
		if (
			Array.isArray(a?.regions) &&
			a.regions.length > 0 &&
			a.regions.every(
				(r) =>
					r &&
					typeof r.uid !== "undefined" &&
					(r.raions == null || Array.isArray(r.raions)) &&
					(r.alerts == null || Array.isArray(r.alerts)) &&
					Object.hasOwn(statusText, r.status),
			)
		) {
			alertData = a;
			alertsAt = Date.parse(a.updatedAt);
		} else alertsAt = 0;
		contactsAt = Array.isArray(b?.threats) ? Date.parse(b.updatedAt) : 0;
		reports = contactsAt ? b.threats.filter(valid) : [];
		history = [
			...new Map(
				[...history, ...reports]
					.filter((x) => Date.parse(x.expiresAt) > Date.now() - 7 * dayMs)
					.map((x) => [x.id, x]),
			).values(),
		].slice(-5000);
		if (contactsAt)
			try {
				localStorage.setItem(storage, JSON.stringify(history));
			} catch {}
		note();
		paint();
		if (opened?.p) district(opened.p, opened.at);
		if (!archive.hidden && cursor == null) histogram();
		renderContacts();
	}
	function histogram() {
		to = Date.now();
		from = to - [1, 1, 3, 7][period] * dayMs;
		if (period === 1) {
			const start = (ms) => {
				let low = ms - dayMs - 2 * hour,
					high = ms;
				while (high - low > 1) {
					const mid = Math.floor((high + low) / 2);
					if (dateKey(mid) === dateKey(ms)) high = mid;
					else low = mid;
				}
				return high;
			};
			to = start(to) - 1;
			from = start(to);
		}
		const counts = bins.map(() => 0);
		for (const x of history) {
			const i = Math.floor(
				((Date.parse(x.reportedAt) - from) / (to - from)) * bins.length,
			);
			if (i >= 0 && i < bins.length) counts[i]++;
		}
		bins.forEach(
			(el, i) =>
				(el.style.height = (counts[i] * 100) / Math.max(1, ...counts) + "%"),
		);
		all("[data-period]").forEach((b) =>
			b.setAttribute("aria-pressed", Number(b.dataset.period) === period),
		);
	}
	for (let i = 0; i < 72; i++) {
		const bar = document.createElement("i");
		bins.push(bar);
		q(".graph").append(bar);
	}
	function pause() {
		clearInterval(play);
		play = null;
		q("[data-play]").textContent = "▶︎";
	}
	function follow() {
		pause();
		period = 0;
		cursor = null;
		histogram();
		renderContacts();
	}
	on(q("[data-history]"), "change", (e) => {
		archive.hidden = !e.target.checked;
		follow();
		setLayers(false);
	});
	on(range, "input", () => {
		pause();
		cursor = from + ((to - from) * range.value) / 10000;
		renderContacts();
	});
	on(q("[data-live]"), "click", follow);
	on(q("[data-speed]"), "click", (e) => {
		pace = (pace + 1) % paces.length;
		e.target.textContent = paces[pace] + "m/s";
	});
	all("[data-period]").forEach((b) =>
		on(b, "click", () => {
			pause();
			period = Number(b.dataset.period);
			histogram();
			cursor = to;
			renderContacts();
		}),
	);
	on(q("[data-play]"), "click", () => {
		if (play) {
			pause();
			return;
		}
		if (cursor == null || cursor >= to) cursor = from;
		q("[data-play]").textContent = "Ⅱ";
		play = setInterval(() => {
			cursor = Math.min(to, cursor + paces[pace] * 6000);
			renderContacts();
			if (cursor >= to) pause();
		}, 100);
	});
	const styleMenu = q(".stylemenu"),
		styleBtn = q("[data-styles]");
	function styleLabel() {
		styleBtn.querySelector("b").textContent =
			style.selectedOptions[0]?.textContent || "";
		all("[data-basemap]").forEach((b) =>
			b.setAttribute(
				"aria-selected",
				String(b.dataset.basemap === style.value),
			),
		);
	}
	function closeStyleMenu() {
		styleMenu.hidden = true;
		styleBtn.setAttribute("aria-expanded", "false");
	}
	function setLayers(show) {
		if (show) closeStyleMenu();
		options.hidden = !show;
		layers.setAttribute("aria-expanded", String(show));
	}
	on(layers, "click", () => setLayers(options.hidden));
	on(styleBtn, "click", (e) => {
		e.stopPropagation();
		const show = styleMenu.hidden;
		if (show) setLayers(false);
		styleMenu.hidden = !show;
		styleBtn.setAttribute("aria-expanded", String(show));
	});
	all("[data-basemap]").forEach((b) =>
		on(b, "click", () => {
			style.value = b.dataset.basemap;
			style.dispatchEvent(new Event("change"));
			closeStyleMenu();
		}),
	);
	styleLabel();
	on(style, "change", () => {
		try {
			localStorage.setItem("kf-radar-basemap-v3", style.value);
		} catch {}
		styleLabel();
		setLayers(false);
		closeStyleMenu();
		applyStyle();
	});
	on(q("[data-reset]"), "click", fit);
	all("[data-zoom]").forEach((b) =>
		on(b, "click", () => map.zoomTo(map.getZoom() + Number(b.dataset.zoom))),
	);
	on(document, "keydown", (e) => {
 if(embedded&&!root.contains(document.activeElement))return;
		if (
			menu.open ||
			e.target.closest("select,input,textarea") ||
			e.ctrlKey ||
			e.altKey ||
			e.metaKey
		)
			return;
		if (e.key === "Escape") {
			setLayers(false);
			closeStyleMenu();
			close();
		}
		if (e.key.toLowerCase() === "r") fit();
		if (e.key.toLowerCase() === "l") {
			style.selectedIndex = (style.selectedIndex + 1) % 3;
			style.dispatchEvent(new Event("change"));
		}
	});
	function tick() {
		stamp.querySelector("time").textContent = fmt(Date.now());
		if (alertsAt && Date.now() - alertsAt > 90000) {
			alertsAt = 0;
			paint();
			if (opened?.p) close();
			note();
		}
		if (contactsAt && Date.now() - contactsAt > 90000) {
			contactsAt = 0;
			reports = [];
			note();
		}
		const timer = q("[data-since]");
		if (timer) timer.textContent = elapsed(timer.dataset.since);
		if (cursor == null) renderContacts();
	}
	tick();
	note();
	const second = setInterval(() => {
			if (!document.hidden) tick();
		}, 1000),
		poller = setInterval(poll, 15000);
	on(document, "visibilitychange", () => {
		if (document.hidden) pause();
		else {
			tick();
			poll();
		}
	});
	return () => {
		abort.abort();
		ro.disconnect();
		pause();
		clearInterval(second);
		clearInterval(poller);
		close();
		map?.remove();
	};
}
