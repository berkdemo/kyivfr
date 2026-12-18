# Civil alert map

An empty radarApiBase leaves both radar views without alert colors. When alerts work but the listener is offline, threat icons are unavailable. A missing report never guarantees safety. Follow Ukrainian civil defense instructions and local sirens.

## Live alert feed

The browser does not call alerts.in.ua directly. It polls `{radarApiBase}/api/alerts`, which the Cloudflare Worker proxies. `data/site-config.json` ships with `radarApiBase` empty, so live colors stay disconnected until that URL is set.

No public CORS-friendly feed can replace the proxy:

- `https://api.alerts.in.ua/v1/alerts/active.json` returns 401 without a token and sends no `Access-Control-Allow-Origin`. Request a token at https://alerts.in.ua/api-request.html. Public sites must proxy it. Do not put the token in the page.
- `https://api.ukrainealarm.com/api/v3/alerts` answers 403 from this network without that service's own key.
- `https://ubilling.net.ua/aerialalerts/` is oblast-only and not browser-CORS-friendly. `https://alerts.com.ua/api/states` is not current.

Turn live raion alerts on with:

1. Worker secret `ALERTS_API_TOKEN` — Bearer token for `https://api.alerts.in.ua/v1/alerts/active.json`.
2. Worker variable `ALLOWED_ORIGIN` — exact site origin, no trailing slash.
3. `radarApiBase` in `data/site-config.json`, or `RADAR_API_BASE` at build time — Worker origin without `/api`, for example `https://kyiv-frontline-alerts.workers.dev`.
4. Threat icons additionally need Worker secret `INGEST_SECRET`, KV binding `THREATS`, and the listener variables `TG_API_ID`, `TG_API_HASH`, `TG_SESSION`, and `RADAR_API_BASE`.

Alert fills do not wait for the threat listener. Rebuild after changing `RADAR_API_BASE`.

## Cloudflare

Use Node 24, a Cloudflare account with Workers KV and an authorized alerts.in.ua API token. Check provider licensing and limits before publishing.

1. From the repository root run the following.

       cd worker
       npx wrangler@4 login
       npx wrangler@4 kv namespace create THREATS

2. Copy the returned namespace ID into wrangler.toml. Set ALLOWED_ORIGIN to the exact HTTPS newspaper origin without a trailing slash. Separate multiple origins with commas. Generate a random ingest secret in a password manager and keep it for the listener.
3. Deploy and enter secrets privately when prompted.

       npx wrangler@4 deploy
       npx wrangler@4 secret put ALERTS_API_TOKEN
       npx wrangler@4 secret put INGEST_SECRET
       curl -fsS https://YOUR-WORKER.workers.dev/api/alerts

4. Verify 27 regions and the source timestamp. The edge cache lasts 15 seconds per location. Monitor quota across locations. The threats endpoint returns 503 until it receives a listener heartbeat. KV is eventually consistent. A poll takes up to 15 seconds plus any propagation time. This is not a guaranteed low-latency service.
5. Set radarApiBase in data/site-config.json to the HTTPS Worker origin without /api, or export RADAR_API_BASE to the same origin and rebuild. From the project root run node scripts/build-pages.mjs and publish dist. Inspect both views before announcing live availability. Keep all secrets out of static files.

## Optional public Telegram reports

Use only channels you have permission to monitor and republish. The parser recognizes a limited set of explicit Ukrainian place names and types. It skips ambiguous origins, can miss inflections and can misclassify messages. Points represent place centers. Dashed lines illustrate a reported direction and do not predict an impact location. Reports expire after 25 minutes. Check samples manually before enabling.

On a Linux VPS with Python 3.11+, put the repository at /srv/kyivfr and run these commands as a dedicated system user with read access to it.

    sudo useradd --system --create-home --home-dir /var/lib/kyivfr kyivfr
    sudo -u kyivfr python3 -m venv /var/lib/kyivfr/venv
    sudo -u kyivfr /var/lib/kyivfr/venv/bin/pip install 'telethon>=1.36,<2'
    sudo install -m 600 -o kyivfr /dev/null /var/lib/kyivfr/listener.env
    sudoedit /var/lib/kyivfr/listener.env

Supply these values in the file, using your own credentials from my.telegram.org and the same ingest secret as above. TG_CHANNELS is optional. The default public channel is @kpszsu.

    TG_API_ID=...
    TG_API_HASH=...
    TG_SESSION=/var/lib/kyivfr/radar
    TG_CHANNELS=
    RADAR_API_BASE=https://YOUR-WORKER.workers.dev
    INGEST_SECRET=...

Authenticate once interactively on the VPS. Stop with Ctrl+C after the first successful heartbeat. Protect the resulting session as a password.

    sudo -u kyivfr sh -c 'umask 077; set -a; . /var/lib/kyivfr/listener.env; exec /var/lib/kyivfr/venv/bin/python /srv/kyivfr/scripts/telegram-threat-listener.py'

Save as /etc/systemd/system/kyivfr-reports.service

    [Unit]
    Description=Kyiv Frontline public reports
    After=network-online.target
    [Service]
    User=kyivfr
    WorkingDirectory=/srv/kyivfr
    EnvironmentFile=/var/lib/kyivfr/listener.env
    ExecStart=/var/lib/kyivfr/venv/bin/python scripts/telegram-threat-listener.py
    Restart=always
    RestartSec=15
    UMask=0077
    NoNewPrivileges=true
    [Install]
    WantedBy=multi-user.target

Enable and verify

    sudo systemctl daemon-reload
    sudo systemctl enable --now kyivfr-reports
    sudo journalctl -u kyivfr-reports -n 30
    curl -fsS https://YOUR-WORKER.workers.dev/api/threats

For an offline parser check, pipe JSON lines with text, source, id and a current ISO reportedAt to node scripts/parse-threats.mjs. Without --send nothing is posted.

## Sources

Simplified Ukraine boundaries and derived centers adapted from [OCHA Ukraine administrative boundaries](https://data.humdata.org/dataset/cod-ab-ukr), CC BY-IGO. Names translated and oblast IDs mapped to alerts.in.ua. MapLibre GL JS license accompanies the bundled files. Map data by OpenStreetMap contributors, OpenMapTiles and OpenFreeMap. Satellite imagery by Esri and partners. Check provider terms for production traffic.

## Public regional feeds

The Sites edition uses worker/public-feeds.js on Cloudflare with two service bindings, POWER to kyiv-frontline-power and ALERTS to kyivfr-live-data. The bridge reads only the public schedule and regional warning paths of thekyivfrontline.com. The browser uses radarApiBase and regionalAlertsOnly in site-config.json. No coordinates, projected tracks, historical targets or district-specific onset times are supplied in this mode. Unreported regions stay unknown. Schedule times are Kyiv local and only today's programs are displayed. Follow official sirens and operator notices.

## Telegram scan without a server (estimated positions)

`worker/threat-scan.js` is a Cloudflare Worker with a 5-minute Cron Trigger. It reads the public pages `t.me/s/<channel>` of the channels in `THREAT_CHANNELS` (default `kpszsu`; `wrangler-threats.toml` ships with six), needs no Telegram login and no AI, and serves `/api/threats` in the format the radar already draws.

- Markers are ESTIMATES at the centre of a named city or oblast, with an arrow when the post names a heading. They are not tracks and never an exact position.
- Only unambiguous lines are used. A destination without a known current place, mixed missile types, cancellations and unverified posts are skipped. Markers expire after 25 minutes.
- Add monitoring channels only if you may republish from them: set `THREAT_CHANNELS = "kpszsu,channel2"`.
- Deploy: `cd worker && npx wrangler@4 kv namespace create THREATS`, put the id and the origins into `wrangler-threats.toml`, run `npx wrangler@4 deploy -c wrangler-threats.toml`, then add a service binding `THREATS_SCAN` to the `kyiv-frontline-threats` Worker on the public bridge (`worker/public-feeds.js` routes `/api/threats` through it).
- Tests: `npm run test:threats`.

Markers merge by type and place. A marker confirmed by two or more different channels is drawn solid and shows the channel count; a single-source marker is drawn faded. Repeats from one channel never raise the count.
