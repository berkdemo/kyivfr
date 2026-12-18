# The Kyiv Frontline

The live desk refreshes every two minutes while open. English and Ukrainian use Ukrinform. Turkish combines available AA, TRT and BBC Türkçe feeds with Ukraine-related headlines first. Headlines link directly to publishers. The English December 17 archive is separate from the live feed. Official NBU rates fall back to labelled Monobank buy/sell quotes. D1 caches upstream data. No scheduled posting.

## Deploy and verify
Run `node build.mjs` with Node 24. Deploy dist/server/index.js as a Worker with the DB D1 binding. Site source manifest uses the existing project ID and "d1":"DB". The worker creates tables on first use. Run `node tests/telegram.mjs` and `python tests/live.py https://the-kyiv-frontline.chivalrousvanilla3.chatgpt.site/` with Playwright and Chromium. tests/browser.py expects a local Worker on port 8392.

## Telegram channel ingestion

The site reads https://t.me/s/kyivfrontline directly on demand and refreshes every two minutes while open. For optional webhook delivery use TELEGRAM_CHANNEL=@kyivfrontline and a dedicated bot added to the intended public channel. Do not replace a polling bot or another webhook. Configure TELEGRAM_CHANNEL (@username) and TELEGRAM_SECRET (a fresh random 64-character hex string) in the Site server environment. Apply the environment revision to the deployment. Never commit credentials. Run `python scripts/telegram.py` from a trusted local terminal with the same secret and a BotFather token. This only registers the webhook. The website never needs the bot token.

New channel posts and edits appear by first line with a link to the original. Messages from other channels and private chats are ignored. Telegram does not send deletions through this webhook. Entries are shown for seven days, older rows pruned on ingestion. To remove a specific post delete its row in D1 telegram by channel and id. The Telegram feed is not translated. Check delivery with a new permitted post and compare /api/channel with its t.me URL.
