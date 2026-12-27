# Storm Sense

Compares 11 free weather models, the US National Weather Service, SNOTEL snow stations and avalanche.org for 208 US and Canadian ski areas and the town of Truckee.

- **Run it live:** install Node 20 or newer, then `npm start`. It prints an address for this computer and one for a phone on the same Wi-Fi. Forecasts refresh when they are over 3 hours old.
- **Save a snapshot:** `npm run fetch` (or `node fetch.mjs tahoe idaho`) writes `public/data/`. Any web host can serve `public/`.
- **Add a ski area:** add one line to `places.mjs`.
- **Behind a proxy:** set `NODE_USE_ENV_PROXY=1`.

## The average, and how it is graded

In the western US the snow average counts some models more through day 4. The weights are `WEIGHTS` in `places.mjs`. Each region file carries the result as `resorts[].average`, which the page and widgets use.

Every refresh saves the next 7 days at each western SNOTEL station to the `history` branch, and `grade.mjs` compares past days with what the stations measured. The page shows the result under Sources once 5 days are graded. The `history` branch holds only data: `forecasts/DAY.json` and `observed/DAY.json`.

No keys or AI calls are used. Open-Meteo is free for non-commercial use, up to about 10,000 calls a day.

## Best day, changes and odds

`public/extras.js` picks the best ski day, compares this forecast with earlier ones (each region file carries them as `past`) and works out storm odds. `odds.mjs` fetches the ensemble runs for the western regions once a day into `data/odds-REGION.json`.

## iPhone widget for friends

`public/widget/` holds a setup page and a script for the free [Scriptable](https://scriptable.app) app. The page is served at `/widget/`. The script reads the published `data/` files, so changes to their fields need a matching change in `public/widget/snow-forecast.js`.

The setup page also has a route for people with a paid Claude plan. They copy `claude-request.txt`, which holds a request to Claude and the whole code of the Claude widget. When that widget's code changes, replace the code in this file too.
