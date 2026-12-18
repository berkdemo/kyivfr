# Ukraine Regional Hub

Use Node 24.10+ and npm ci from the repository root, including dev dependencies. No framework or database is required.

    npm run typecheck && npm run lint && npm run test:hub
    npm run worker -- --dry-run
    npm run worker -- --once
    npm run build
    python3 -m http.server 8395 --directory dist

Open /ukraine/ or /ukraine/kyiv/. With Python Playwright and Chromium installed, run python3 tests/hub.py http://localhost:8395. Use CHROMIUM for a custom build browser. Unavailable feeds are null. The build rejects test fixtures. NBU quotes fall back to the dated PrivatBank saleRateNB archive, then the cash midpoint, then Monobank, and finally the last cached rates. Regenerate draft-07 schemas with node services/ukraine-worker/validate.mjs after editing contracts.mts.

## Configuration

Set these server-side variables in a private environment file outside the checkout.

- OPENAI_API_KEY or GEMINI_API_KEY enables text and image extraction. OPENAI_MODEL and GEMINI_MODEL override defaults. OpenAI takes priority. Dry runs call configured APIs and can incur charges, but never write state or feeds.
- CHANNELS_FILE points to a private JSON file. Defaults to channels.json. Only configure authorized public sources. Replace the examples below with verified handles, omitting @. Use exact keys from data/regions.json. Omit region for the national grid source.
- POLL_SECONDS defaults to 60. ECONOMY_SECONDS defaults to 1800. NBU is requested with a browser User-Agent and Accept: application/json. If that request fails, USD and EUR fall back to the PrivatBank saleRateNB archive for the Kyiv date, then the PrivatBank cash midpoint, then Monobank. The last valid NBU and PrivatBank quotes are kept in fx-cache.json beside STATE_FILE (override with FX_CACHE_FILE) and are reused when every bank is unavailable. They are never replaced with the checked-in demo rates. Minfin public national and regional fuel tables supply prices per litre where complete. A fuel report date is represented as midnight UTC. FUEL_URL optionally replaces both tables with HTTPS JSON containing fuel_avg_uah and an optional regions map from slug to the same price object.
- DATA_DIR defaults to data/. STATE_FILE defaults to services/ukraine-worker/.state.json. Keep state private, persistent and outside the served directory. Use one writer per directory. A production deployment should start with an empty writable feed directory or validated live files. Never seed live data from simulations.

~~~json
{
  "threats": [{"channel":"kpszsu"}],
  "power": [{"channel":"Ukrenergo"},{"channel":"verified_operator","region":"kyiv","operator":"DTEK Kyiv"}],
  "regional_news": [{"channel":"verified_news","region":"lviv"}]
}
~~~

National grid data is required before publishing power. Both banks and national fuel are required before publishing pulse. Each feed updates independently, preserving last valid observations on failure. Pending next-day schedules roll over on Kyiv time. Unsupported layouts and ambiguous posts can be skipped. Verify operators, publication rights, translations and extracted schedules before public use. Alert counts cover monitored regions only. Public warning categories are rendered without locations, coordinates or flight paths. Follow official warnings and local sirens.

## Continuous service

Install as /etc/systemd/system/kyiv-hub.service. Create a dedicated user and allow writes only to the feed and state directories. Set DATA_DIR=/var/lib/kyiv-hub/feeds and STATE_FILE=/var/lib/kyiv-hub/state.json in /etc/kyiv-hub.env. Serve the three generated filenames at /data/ via the web server. Use revalidation or a short cache lifetime. Static-only hosts require a separate sync or rebuild and deployment after each update. Keep other data assets in place.

~~~ini
[Unit]
Description=Kyiv Frontline regional feeds
After=network-online.target
[Service]
User=kyivhub
WorkingDirectory=/srv/kyivfr
EnvironmentFile=/etc/kyiv-hub.env
StateDirectory=kyiv-hub
ExecStart=/usr/bin/node --use-system-ca --use-env-proxy services/ukraine-worker/worker.mjs
Restart=always
RestartSec=15
NoNewPrivileges=yes
[Install]
WantedBy=multi-user.target
~~~

    sudo systemctl daemon-reload
    sudo systemctl enable --now kyiv-hub
    sudo journalctl -u kyiv-hub -f

Alternatively, run from the service user's crontab with a readable environment file. Each invocation polls all sources, so use a suitable quota and avoid running both schedulers.

    */5 * * * * cd /srv/kyivfr && flock -n /var/lib/kyiv-hub/worker.lock /usr/bin/node --env-file=/etc/kyiv-hub.env --use-system-ca --use-env-proxy services/ukraine-worker/worker.mjs --once
