# The Kyiv Frontline app

Expo (React Native) app for iPhone and Android. News, live alerts, power outage schedules and natural hazards for any followed city. It reads the site's public feeds and holds no keys. This repository is public: never commit Apple, Google or push credentials.

    npm ci
    npm test && npm run typecheck
    npx expo start

`npx expo start` prints a code to open the app in Expo Go. Requests to the alert bridge are refused in a desktop browser on localhost, so use a phone for live alerts.

A browser preview is at https://kyiv-frontline-app-preview.berkecankelleci.workers.dev (`worker/preview.js`). The `App preview` workflow publishes it on every push to a `claude/` branch that changes the app. Notifications do not work there.

## Adding a country

News and worldwide hazards (USGS, GDACS) work everywhere. Everything else is declared per country in `src/countries.ts`: outage schedules, air raid alerts and official warnings. Ukraine has outages and air raids. The United States has National Weather Service warnings.

## Rules that must hold

- Missing or old data is shown as unknown, never as "no alert" or "power on".
- An emergency outage cancels the plan and its reminders.
- Either the push server or the phone sends outage reminders, never both.
- Air raid alerts send no notifications. The current source is too slow for that.

## World news

The Worker in `worker/world.js` collects world news every 15 minutes and keeps it in KV. Phones never ask Wikipedia directly. Tests: `npm run test:world` in the repository root.

- Events come from Wikipedia's Current events portal (CC BY-SA 4.0). Only sourced lines are used. Anyone can edit those pages, so a new or changed text is shown only after two collections in a row.
- Articles come from Global Voices (CC BY 3.0): title, summary and link. Their photos have other licences and are not used.
- The credit line under the list is required by both licences. Before adding a source, check that it allows commercial use. Agência Brasil and UN News were left out for that reason.

## Notifications

The Worker in `worker/push.js` sends outage reminders, schedule changes and emergency outages through Expo's push service. It stores a push token, language and followed places for each phone, and forgets the phone when the app is removed or the last notification is turned off. Tables: `worker/push-schema.sql`. Tests: `npm run test:push` in the repository root. `/health` answers 503 when the cron has stopped.

It needs an Expo project. Until then the phone schedules its own reminders from the last schedule it loaded.

    npx eas init          # writes extra.eas.projectId to app.json
    npx eas credentials   # creates and stores the Apple push key with Expo

## City and map data

`scripts/build-geo.py` rebuilds `assets/data` from GeoNames (CC BY 4.0), Natural Earth land and the site's own oblast outlines.
