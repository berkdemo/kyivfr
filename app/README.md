# The Kyiv Frontline app

Expo (React Native) app for iPhone and Android. News, live alerts, power outage schedules and natural hazards for any followed city. It reads the site's public feeds and holds no keys. This repository is public: never commit Apple, Google or push credentials.

    npm ci
    npm test && npm run typecheck
    npx expo start

`npx expo start` prints a code to open the app in Expo Go. Requests to the alert bridge are refused in a desktop browser on localhost, so use a phone for live alerts.

## Adding a country

News and worldwide hazards (USGS, GDACS) work everywhere. Everything else is declared per country in `src/countries.ts`: outage schedules, air raid alerts and official warnings. Ukraine has outages and air raids. The United States has National Weather Service warnings.

## Rules that must hold

- Missing or old data is shown as unknown, never as "no alert" or "power on".
- An emergency outage cancels the plan and its reminders.
- Either the push server or the phone sends outage reminders, never both.
- Air raid alerts send no notifications. The current source is too slow for that.

## Notifications

The Worker in `worker/push.js` sends outage reminders, schedule changes and emergency outages through Expo's push service. It stores a push token, language and followed places for each phone, and forgets the phone when the app is removed or the last notification is turned off. Tables: `worker/push-schema.sql`. Tests: `npm run test:push` in the repository root. `/health` answers 503 when the cron has stopped.

It needs an Expo project. Until then the phone schedules its own reminders from the last schedule it loaded.

    npx eas init          # writes extra.eas.projectId to app.json
    npx eas credentials   # creates and stores the Apple push key with Expo

## City and map data

`scripts/build-geo.py` rebuilds `assets/data` from GeoNames (CC BY 4.0), Natural Earth land and the site's own oblast outlines.
