# Civil alert map

An empty radarApiBase leaves both radar views without alert colors. When alerts work but the scanner is offline, threat icons are unavailable. A missing report never guarantees safety. Follow Ukrainian civil defense instructions and local sirens.

## Live alert feed

The browser does not call alerts.in.ua directly. It polls `{radarApiBase}/api/alerts`. `data/site-config.json` ships with `radarApiBase` pointing at the public bridge Worker.

No public CORS-friendly feed can replace the proxy:

- `https://api.alerts.in.ua/v1/alerts/active.json` returns 401 without a token and sends no `Access-Control-Allow-Origin`. Request a token at https://alerts.in.ua/api-request.html. Public sites must proxy it. Do not put the token in the page.
- `https://api.ukrainealarm.com/api/v3/alerts` answers 403 from this network without that service's own key.
- `https://ubilling.net.ua/aerialalerts/` is oblast-only and not browser-CORS-friendly. `https://alerts.com.ua/api/states` is not current.

The live site uses `radarApiBase` in `data/site-config.json`, currently the `kyivfr-public-bridge` Worker. Rebuild after changing `RADAR_API_BASE`.

## Sources

Simplified Ukraine boundaries and derived centers adapted from [OCHA Ukraine administrative boundaries](https://data.humdata.org/dataset/cod-ab-ukr), CC BY-IGO. Names translated and oblast IDs mapped to alerts.in.ua. MapLibre GL JS license accompanies the bundled files. Map data by OpenStreetMap contributors, OpenMapTiles and OpenFreeMap. Satellite imagery by Esri and partners. Check provider terms for production traffic.

## Public regional feeds

The Sites edition uses worker/public-feeds.js on Cloudflare with two service bindings, POWER to kyiv-frontline-power and ALERTS to kyivfr-live-data. The bridge reads only the public schedule and regional warning paths of thekyivfrontline.com. The browser uses radarApiBase and regionalAlertsOnly in site-config.json. No coordinates, projected tracks, historical targets or district-specific onset times are supplied in this mode. Unreported regions stay unknown. Schedule times are Kyiv local and only today's programs are displayed. Follow official sirens and operator notices.

## Telegram scan without a server (estimated positions)

`worker/threat-scan.js` is a Cloudflare Worker with a 5-minute Cron Trigger. It reads the public pages `t.me/s/<channel>` of the channels in `THREAT_CHANNELS` (default `kpszsu`; `wrangler-threats.toml` ships with six), needs no Telegram login and no AI, and serves `/api/threats` in the format the radar already draws. It imports `validate` from `worker/radar-proxy.js`.

- Markers are ESTIMATES at the centre of a named city or oblast, with an arrow when the post names a heading. They are not tracks and never an exact position.
- Only unambiguous lines are used. A destination without a known current place, mixed missile types, cancellations and unverified posts are skipped. Markers expire after 25 minutes.
- Add monitoring channels only if you may republish from them: set `THREAT_CHANNELS = "kpszsu,channel2"`.
- Deploy: `cd worker && npx wrangler@4 kv namespace create THREATS`, put the id and the origins into `wrangler-threats.toml`, run `npx wrangler@4 deploy -c wrangler-threats.toml`, then add a service binding `THREATS_SCAN` to the `kyiv-frontline-threats` Worker on the public bridge (`worker/public-feeds.js` routes `/api/threats` through it).
- Tests: `npm run test:threats`.

Markers merge by type and place. A marker confirmed by two or more different channels is drawn solid and shows the channel count; a single-source marker is drawn faded. Repeats from one channel never raise the count.
