# Power outage feed (no AI)

`worker/power-feed.js` is a Cloudflare Worker with a Cron Trigger (every 10 minutes). It reads:

- the open dataset `Baskerville42/outage-data-ua` (MIT) for Kyiv Oblast, Odesa and Poltava;
- the server-rendered HTML of `svitlo.live/ivano-frankivska-oblast` for Ivano-Frankivsk.

It converts them to the `power` contract, validates them with the same zod schema as the site and stores the result in KV.
It serves `/data/power.json`. A region without a complete schedule for today (Kyiv time) is dropped and the site shows "No data".
Nothing is guessed: unknown cell values or a changed page layout make that region's data disappear instead of showing wrong times.

Not covered: Kyiv city (60 groups) and Dnipro (18 groups) do not fit the 12-queue contract. Other oblasts need a source.

Check Svitlo.live's terms before relying on it commercially. The parser reads only the public HTML page.

## Deploy

    cd worker
    npx wrangler@4 login
    npx wrangler@4 kv namespace create POWER      # copy the id into wrangler-power.toml
    # edit wrangler-power.toml: ALLOWED_ORIGIN, routes (your domain), kv id
    npx wrangler@4 deploy -c wrangler-power.toml
    curl -s https://YOUR-DOMAIN/data/power.json | head -c 300

The first request fills the KV if the cron has not run yet.

## Tests

    npm run test:power
