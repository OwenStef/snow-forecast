# Storm Sense

Compares 11 free weather models, the US National Weather Service, SNOTEL snow stations and avalanche.org for 210 US and Canadian ski areas and the town of Truckee. Another 100 ski areas in Japan and Europe use the 9 models that reach them.

- **Run it live:** install Node 20 or newer, then `npm start`. It prints an address for this computer and one for a phone on the same Wi-Fi. Forecasts refresh when they are over 3 hours old.
- **Save a snapshot:** `npm run fetch` (or `node fetch.mjs tahoe idaho`) writes `public/data/`. Any web host can serve `public/`. With no regions named, the western US is always fetched, the rest of North America every 6 hours, and Japan and Europe at 3am and 3pm local time.
- **Backcountry:** 153 touring spots in the West, Alaska, New England and New York have their own regions (area `Backcountry` in `places.mjs`) and refresh at 3am and 3pm.
- **Add a ski area:** add one line to `places.mjs`. A touring spot also needs an entry in `spots.mjs`. A test fails if the daily total gets too close to Open-Meteo's free limit.
- **Behind a proxy:** set `NODE_USE_ENV_PROXY=1`.
- **What has been tried so far:** `research/README.md` lists every test, what worked, what didn't and what is still running.

## The average, and how it is graded

In the western US the snow average counts some models more through day 4, and in British Columbia and Alaska on day 1. The weights, and what they were tested on, are in `WEIGHTS` in `places.mjs`; a region's `weights` names its list. Everywhere else every model counts the same. Each region file carries the result as `resorts[].average`, which the page and widgets use.

Gusts have their own weights, in `GUSTS` in `places.mjs`, with what they were tested on. `AIR` says in which regions they are used, and through which day. The lift warnings and chances were set on an equal average, so each region file also carries that: `wx.even` (strongest gust) and `wx.steady` (average of the hourly gusts). Set new lift numbers on those two, not on `wx.gust`. Low temperatures have weights too, in `LOWS`, and so do daytime highs, in `HIGHS`. Hourly temperatures and the snow level stay equal, because closer temperatures did not make the snow totals closer. So an hourly table can peak a degree or two under the high.

Every refresh saves the next 7 days at each western SNOTEL station to the `history` branch, and `grade.mjs` compares past days with what the stations measured. The page shows the result under Sources once 5 days are graded. The `history` branch holds only data: `forecasts/DAY.json` and `observed/DAY.json`.

The East, Midwest and British Columbia are graded too, once a day, against the stations in `gauges.mjs`. It changes no forecast and adds no Open-Meteo calls. US reports come from NOAA's GHCN-Daily archive (CoCoRaHS volunteers, CC BY 4.0, and Weather Service observers), which runs about 6 days behind. British Columbia's come from the province's hourly snow water sensors (Open Government Licence - British Columbia). A day runs from one reading to the next, usually 7am to 7am. Their files are in `gauges/` on the `history` branch, and their scores are under `gauges` in `scores.json`. Alberta, eastern Canada, Alaska, Japan and Europe are not graded.

No keys or AI calls are used. Open-Meteo is free for non-commercial use, up to about 10,000 calls a day.

The regions listed in `own.mjs` don't use those calls. For them, each refresh starts Open-Meteo's own program (a pinned version, in `forecast.yml`), which reads the files Open-Meteo publishes free on Amazon. If it fails, a model is missing or out of date (`REACH`), or its clock is wrong, the refresh asks the normal address instead. `SOONER` can list regions to refresh more often than `every` while the program answers; those extra refreshes never use the normal address, so the daily sum doesn't change. The "Test Open-Meteo's own program" workflow, started by hand, compares the two hour by hour for the regions you name. Test results and what comes next are in `research/forecast-source.md`.

## Avalanche forecasts

`avalanche.mjs` writes `data/avalanche.json` on every refresh. In the US it comes from avalanche.org: each zone's rating, dates, advice and link, unchanged, and which zone each US place is in. Ratings by elevation, avalanche problems and the next day come from an avalanche.org address its documentation does not mention; `DETAIL` in `public/avalanche.js` turns them off. `GUIDES` in `places.mjs` links a spot to the group that looks after it. `public/avalanche.js` reads the format, on the server and in the page. Backcountry pages also ask avalanche.org directly. The site never works out a danger level, never shows an expired one as current, and keeps backcountry spots out of the best day and "most snow" picks.

In Europe, `europe.mjs` reads the official bulletins that avalanche.report collects, on the server only because some are several megabytes. Bavaria (Garmisch-Classic and Zugspitze) is the exception: it gave permission on 2026-12-28 to use its own CAAML file under [its terms](https://lawinenwarndienst.bayern.de/presse/#presseinformationen) (CC BY 4.0). Its terms ask for the credit "Lawinenwarndienst Bayern" with a link to its current bulletin, the publication and validity times, a clear note on anything shortened, and a clear note when data could not be updated. Keep those when changing the page. The page also asks for that file itself. `SERVICES` holds each service's terms, credit and link: a service without `rated` is a link only. `AREAS` holds the warning region of each ski area, from the EAWS outlines of 2026-12-27. After adding a ski area in Europe, or when the services redraw their regions, look its region up again. An unlisted ski area shows a link to the European services.

## Best day, changes and odds

`public/extras.js` picks the best ski day, compares this forecast with earlier ones (each region file carries them as `past`) and works out storm odds. `odds.mjs` fetches the ensemble runs for the western regions once a day into `data/odds-REGION.json`.

**Lift holds.** For Palisades Tahoe, Mammoth, Heavenly, Kirkwood and Deer Valley, `HOLDS` in `public/extras.js` gives the daytime gust from which "lifts may go on hold" shows. The numbers were set on winter 2025-26 and checked on December 8 to 27, 2026: 15 of 21 days with 2 or more lifts on hold were caught the day before, with 5 false alarms on 79 other days. The old rule of 55 mph caught none of them, and still applies everywhere else. Heavenly and Kirkwood do not say why a lift is on hold, so some of those days may not be wind. Wind direction was tried and did not help. The site uses no lift status.

**Chance of a lift hold.** Palisades Tahoe, Sugarloaf, Sunday River, Stowe, Stratton, Big Sky, Snowbird, Park City, Kirkwood and Whistler Blackcomb show a chance instead. At Palisades it covers the ski area (2 or more lifts) and 19 single lifts, up to 5 days ahead. It comes from `steady`, the average of the hourly gusts from 6 AM to 6 PM, through the curves in `CHANCE` in `public/extras.js`. It was tested on 413 days in three winters with whole weeks left out of the tuning: days given 50 to 70% had holds on 35 of 47, and days given under 10% on 1 of 157. For a single lift the chances said 1, 7, 15, 24, 39, 62 and 75% came true 1, 6, 16, 27, 36, 59 and 71% of the time. A place gets a chance only when it has 15 or more hold days on record and beats the warning in at least 90% of resampled weeks. Mammoth, Heavenly, Kirkwood and Deer Valley did not get there on one winter, so they keep the warning. The lift records came from two public archives, [ski-run-scraper](https://github.com/jacobschulman/ski-run-scraper) and [tahoe-lift-rulebook](https://github.com/evmonaha880/tahoe-lift-rulebook).

Stowe (4 lifts), Stratton (2), Sugarloaf (6) and Sunday River (6) also have a chance, from the same ski-run-scraper archive: a check of every lift about each half hour since November 2025. For the whole mountain (`any`) nine eastern mountains share one steepness and ceiling, which beat separate ones in 96% of resampled weeks. On weeks left out of the tuning, days given 50% or more had 2 or more lifts held on 7 of 10 at Stowe, 13 of 20 at Stratton, 22 of 32 at Sugarloaf and 6 of 10 at Sunday River. Days given under 10% had them on 3 of 77, 2 of 63, 0 of 19 and 5 of 48.

Sugarloaf and Sunday River first had curves from older records, saved by [abkfenris/sugarloaf](https://github.com/abkfenris/sugarloaf) (2020-21 and 2021-22) and [abkfenris/SundayRiverConditions](https://github.com/abkfenris/SundayRiverConditions) (2020-21 to 2023-24). Those show each lift once or twice a day, so they miss short holds, and the curves ran far too low: since November 2025 they said 14 hold days at Sugarloaf where 41 were seen, and 10 at Sunday River where 21 were seen. The old records now only help rank the lifts, with one shift for the whole mountain. The new curves did better at Sugarloaf in over 99% of resampled weeks, and at Sunday River in 72%, so that one is less sure. Both ran high in December 2026 (Sugarloaf about 5 days said, none seen; Sunday River 4 said, 1 seen). `last` and `days` end a lift or place where it stopped passing on real forecasts.

Whistler Blackcomb has a different number (`closed`): the chance that upper lifts never open that day. It comes from lift opening alerts for winters 2016-17 to 2020-21 ([wjmatthews/wb_lift_openings](https://github.com/wjmatthews/wb_lift_openings)) and ski-run-scraper since November 2025, 594 days. The records do not say why a lift stayed closed, so the page never calls it a wind hold. Our gust was not kept in the older winters, so it is worked out from NOAA's HRRR for the same day (r = 0.92). Days given 50% or more had 2 or more of the 5 lifts closed on 19 of 30, and days under 10% on 11 of 384. Since November 2025 it ran low: 10 days said, 17 seen of 98.

Big Sky (Lone Peak Tram and Shedhorn 4) passes only when 22 mountains are fitted together, with one steepness and ceiling and each at its own level. It had 27 hold days in 121, the chances said 26, and they beat its usual rate in 96 to 98% of resampled weeks. Its two lifts climb slowly with the wind, so a windy day there can say “two or more lifts” without naming one. The same model did not beat the warning at Mammoth, Heavenly, Kirkwood or Deer Valley, and neither did adding wind direction, so they keep it.

Tried and left out: Mount Snow (did not beat its usual rate in December 2026), Attitash (weak), Killington (its holds do not follow the wind), Okemo, Sugarbush, Tremblant, Loon, Hunter, Mount Sunapee, Seven Springs, Cypress and Wildcat (too few hold days).

Direction: at Sugarloaf, southwest wind holds Skyline and Whiffletree at lower gusts than northwest wind. At Sunday River nearly all holds come with northwest and north wind, but the gust forecast already carries that. Added to our gust, direction did not pass at either place, nor at Stowe, Stratton or Mount Snow on last winter's records.

Snowbird (Baldy and Mineral Basin) and Park City (the whole mountain only) use wind and new snow together. Wind alone did not beat the usual rate at either. `wx.before` in the region file holds the mid-mountain snow for the 24 hours before 6 AM on days 0 to 5, only for places whose `any` in `CHANCE` has `snow`. For yesterday and today, whose hours drop out of a forecast as they pass, `snowBefore` takes it from the copies in `past`. On weeks left out of the tuning they beat the usual rate in 98% (Snowbird, 24 hold days in 142) and over 99% (Park City, 28 in 133) of resampled weeks, and beat it again on real forecasts made 1 to 5 days ahead for December 7 to 27, 2026. Days given 50% or more had holds on 9 of 12 and 8 of 13. The status there does not say why a lift was on hold, so the page says "lift holds", without wind. Kirkwood (the whole mountain, The Wall, Sunrise, Caples Crest, Cornice Express and The Reut) works the same way since it beat its own warning in 92 to 94% of resampled weeks, on 4 of 4 ways of leaving weeks out (30 hold days in 124). On real forecasts for December 7 to 27, 2026 its average squared miss was 0.064 against 0.148 for the warning, one day ahead. Days given 50% or more had holds on 19 of 27. Its number in `HOLDS` now shows only when `wx.before` is missing. New snow did not help at Heavenly, Deer Valley, Crystal, Jackson Hole or Palisades. At Mammoth it came close (80 to 86%). At Mount Snow it passed on last winter but did worse than the usual rate in December 2026. The day's low was tried too: it helped at Stowe and Sunday River last winter, but did worse at Stowe in December 2026 and passed only 3 of 4 splits at Sunday River, so it is not used.

**Limits a ski area publishes.** Monarch and Mt. Ashland say at what forecast gusts they expect to hold or close lifts. `OWN_LIMITS` in `public/extras.js` keeps those numbers with a link, and the page shows which one the Weather Service's hourly gust reaches (and its direction, where the limit names one). There are no lift records to test them, so there is no chance and no claim of our own. To add a ski area, it must publish a number for forecast gusts. A general remark such as "around 40 mph" is not enough.

**Where holds show.** Ski areas in `HOLDS` or `CHANCE` get a "Lift wind holds" row on their page: the worst day and its lifts in one line, with other days named only when a lift is at 40% or more, then each day with a lift at 20% or more, and one line for the calm days. Opening a day lists its lifts. Seven or more lifts at risk are counted, not named. Without a chance, the row gives the days of the warning. The Weather row mentions holds only when someone has hidden this row. A new place in `CHANCE` needs no change to the page.

## Storm times and day pages

Each refresh also writes `data/hours-REGION.json`: the average hour by hour for 7 days, from the same forecasts, so it costs no extra calls. `public/hours.js` turns it into storm start, peak and stop times. Only ski area and day pages load it. The storm box, the rain or snow line and the day page take their hours from `event()` and their words from `falls()` in `index.html`, so that they cannot disagree. The rain or snow line uses the same file, which also carries the Weather Service's own snow level, wind and cloud (`nws`). Our own snow level is the height where wet bulb (air temperature corrected for humidity) is 1 °C. The humidity comes from the Weather Service grid that is already fetched, so in Canada, abroad and past about 7 days the line is where air is 1 °C. Snow totals don't use humidity: the same rule did not pass on snow totals over two past winters. A single day has its own address, `#AREA/YYYY-MM-DD`, such as `#kirkwood/2026-12-29`. A date that is over opens the ski area instead.

### Snow in words

`Hours.snowType()` places the falling snow on a scale of inches of snow per inch of water, and names it: wet, heavy snow (under 9), dense powder (9 to 12), soft powder (12 to 15) or light, dry powder (15 or more). In the Sierra Nevada the first one is "Sierra cement". It changes no snow total. The scale comes from the temperature while it snows and the water in 24 hours, fitted on snowfalls in winters 2024-25 and 2025-26 whose snow and water were both measured (GHCN-Daily and CoCoRaHS). The band is the middle half of past snowfalls like it. Forecasts were from the first hours of each run.

| Winter 2023-24, not used to fit the scale | West | East and Midwest |
|---|---|---|
| Snowfalls inside the band, which should be half | 52% | 48% |
| Wet, heavy snow: denser than typical snow (12:1) | 86% | 89% |
| Light, dry powder: lighter than typical snow | 81% | 80% |

Blower (20:1 or lighter) is the light end of the scale, but no forecast is called blower, because no rule tried got it right most of the time: 36% in the West and 42% in the East at best. "Cascade concrete" fell short in a first test, and nothing in the data shows graupel. The words show only where they were tested: the US without Alaska. Most observers were lower than ski area summits (the median western one is at 5,900 ft), and NBM and HRRR, which count most on the site, were not in the test. ECMWF forecasts from November and December 2026 still held up in the West 3 and 5 days ahead (wet 80% and 77%, light 77% and 77%), though the band held 42 to 43% of snowfalls and not half. Snow that starts more than 5 days out gets no word.

The totals use `snowRatio()`, which gives 10 or more in cold snow however wet the storm is, so in big, wet storms they run deeper than this scale would. New snow also settles before observers measure it.

`Hours.coldClear()` is true for a cold, clear night after a thaw. In February to April 2026, 73% of those nights were measured below freezing and clear at 46 western airports, against 31% of all nights after a thaw. Whether the snow refroze was not measured, so never write that it did.

## How each number is worked out

"How this is calculated", and the i on the best day card, open a short brief over the page. The briefs are in `public/methods.js`, one for each kind of number, and "How this forecast is made" lists them all. **When a rule or a test result changes, change its brief too.** To add one, add it to `LIST` and put `${method('KEY')}` at the end of the section's small print, so that it takes no line of its own. A brief gets the region and place on the screen, so it can say what applies there. Pages that mix regions get the general version. A ski area that gets a lift hold chance (`CHANCE`) also needs a line in `HOLD_TESTS`, and a test fails without one.

## Units, regions and sharing

Everything inside is in inches, feet, °F and mph; `index.html` converts on the screen only. The units and the order of Favorites are saved as `storm-units` and `storm-favorites-sort`, outside the `snow-` options that accounts carry. A phone set to another country starts in metric.

Forecast and Outlook stay with the region of the ski area you just looked at (`follows()`), without changing your saved region. `#compare/alta,vail` shows the ski areas someone shared, without touching your stars. Red warnings are matched to a place by its Weather Service zone or county (`resorts[].zones`, `alerts[].zones`). The search also knows nearby towns, landmarks, old names and misspellings. They are in `public/extras.js`: `NAMES` for names of one place, `SHARED` and `CLOSE` for names that fit several, which show every one. Each fetch writes `NAMES` to `data/names.json`, where the widgets look up a name someone typed.

A total can count models that stop before its period ends. The table marks those with a star, and the range uses only models that reach at least 80% of the period.

## Settings, behind the cog

Weather pages show only weather. Everything else is behind the cog at the top right (`cog`), on `#settings`: the account, units, the page the app opens to, storm alerts, Customize, how the forecast is made, and the widget in a drop-down that is closed on every visit. `settings()` draws it and needs no forecast. Each Customize screen has an address (`EDITS`, like `#settings/areas`). Done goes back in the trail to the last page that is not a menu page (`base()`, `leave()`), and `storm-from` and `storm-place` remember that page for the tab while someone is on the account or alerts page. A new option goes in `settings()`, not on a weather page.

## How a page unfolds

A ski area's page opens as rows. Each row gives its short answer (`answers()` in `public/index.html`) and opens its section in place. From 900 px wide the rows stay on the left with one section open beside them, and the tabs move to the top. The rows follow the order and hidden sections saved in Customize. To add a section, add it to `PARTS.page`, to `parts` in `resort()`, and give it an answer in `answers()`. The four sections on the models (`DETAIL`) share one row, "How sure is this forecast?", unless someone moved them up. On a touring spot only the storm, rain line and weather sections are rows: avalanche danger is never folded. A region lists its first six places, plus every favorite, until you ask for the rest.

## Season passes and Near me on Regions

`public/passes.js` lists the ski areas on the Epic, Ikon and Indy passes by id, with the season they were checked for and where. **Check them every fall**, change `season`, and raise the file's `?v=`. The pass someone picks is saved as `storm-pass`, on that device only. It filters the list and the search on Regions and nothing else. Near me sorts by straight-line distance with the `lat` and `lon` in `data/regions.json`. It asks for a location only after a tap and never saves it.

## Backcountry tab and spot pages

`#backcountry` lists the touring spots: search, Near me, starred spots, then states. `#backcountry/map` loads Leaflet (`public/leaflet.js`, BSD license beside it) with USGS Topo tiles only when it is opened. Pins are never colored by danger.

**Cat and heli skiing** is a section of the same tab, British Columbia first. `public/cats.js` lists each company with its type, town, season, link and, where the skiing is near one, a place we forecast. It holds facts and links only, never their words, photos, maps or prices, and costs no forecast calls. "Not confirmed" means their site gave no sign of this winter, not that they closed. The rows show no avalanche rating, because the nearest place can be in another zone. **Check every company each fall**; from `until` on, the page drops the old dates by itself. The search on the tab finds them too.

Weather alerts are asked for on every run for all US regions, whatever the age of their forecast, and the page asks the Weather Service again when it opens (`alertsNow()`). `alertsAt` says when they were last checked.

`#map` opens on your starred ski areas, or on your region when there are none, and Whole West zooms out. `#map` is a map with eight layers, and `#map/<place id>` opens it at that place. `public/maps.js`, `map-sources.js`, `maps.css`, `map-lines.json` (borders and water from Natural Earth, public domain) and Leaflet load only when it is opened. Everything is asked for by the phone itself, so it uses no Open-Meteo calls. The one exception is `data/warnings.json`, which each refresh writes (`world-warnings.mjs`), because a web page can't read that service. Each layer picks its source from the middle of the map (`zone()`): the lower 48, Canada and Alaska, Japan, Europe, or the rest of the world:

- **Radar:** the last 3 hours, then a model for the next 18, all redrawn in the same colors. US and Canada: Environment Canada's North American radar, then NOAA's HRRR from Iowa State (US) or Canada's RDPS (Canada and Alaska). Europe: EUMETNET OPERA, read in pieces straight from its GeoTIFF files (CC BY 4.0). Japan: the weather agency's tiles. Neither can tell rain from snow, so they get a color of their own. Elsewhere no radar is shared in a way this page can use, so only Canada's world model (GDPS) shows, and the map says so. Environment Canada asks heavy users, over 86,400 requests a day, to get in touch. Playing the whole loop once makes about 16.
- **Forecast:** the totals in `data/regions.json`, which also holds each ski area's `lat` and `lon`.
- **Snow depth:** NOAA's daily analysis (lower 48), Canada's CaLDAS (Canada and Alaska), the Japanese agency's hourly analysis, and GDPS elsewhere and in very wide views. Checked in December 2026: NOAA was within 10 inches at 73 of 88 western SNOTEL stations. Against 35 US mountain stations, CaLDAS was within half to double at 80%. GDPS managed that at only 26% of 57, typically 32 cm too low, so the map calls it a rough model and leaves it out of the ski areas' popups.
- **Warnings:** the US, Canadian and Japanese services' own winter alerts, asked for live. The rest come from the WMO's Severe Weather Information Centre through `data/warnings.json`, as fresh as the last refresh. Its terms ask that the issuing service is named. Not every country takes part.
- **Big storms:** the chance of 4, 8 or 12 inches or more on each of the next 3 days. The Weather Prediction Center in the lower 48, Canada's REPS in Canada and Alaska, and its GEPS elsewhere. Those two count snow as ten times as deep as the water in it.
- **Satellite:** NASA's daily picture (VIIRS, through GIBS), which covers the world. In the far north it is too dark in winter, and the map says so.
- **Japan's weather agency:** its terms ask for its website to be credited, with a note that we edited it, and it asks sites not to harvest it by program. So only the reader's browser asks, and only its measurements and its own warnings are shown. Don't put its name or logo in a feature's name.
- **Aspect:** the way each slope faces, anywhere in the world, from zoom 11. `public/pit/shade.mjs` works it out in the browser from the same Mapterhorn tiles as the snowpack page (`terrain.mjs`), over the same 50 m. A tap gives the aspect and the height. It never shows steepness, and the colors avoid red and green, so that no color reads as safe or dangerous. Flat ground, under 5° on the map, has no color. At pits people had written an aspect for, the typical miss was 18° in the western US and 20° everywhere.
- **Ski runs:** built, but switched off (`RUNS` in `maps.js`) until OpenSnowMap agrees to its tiles being used here.

Slope steepness was tried and left out: worked out from the free elevation tiles, it showed 39% of ground of 30° or more as less than 30°. The finer Mapterhorn heights still showed 54% of pits written as 30° or more as less, so it stays out.

A spot's page starts with the avalanche center's rating, then last night's snow and wind at the nearest stations (`public/morning.js`), the road, and the forecast. It states facts only and never says whether to go. The old `#SPOT/morning` links open the same page. Parking, rules and links are in `spots.mjs`, which every fetch writes to `data/spots.json`. Directions show only for spots with a checked parking point (`start`) or a street address (`address`). The lot can be miles from the spot's own point in `places.mjs`, which the forecast uses, and the page says how far. It says "not stated" when no source says whether a lot is plowed. Many of the points come from OpenStreetMap and Overture map data, so keep the credit at the bottom of the page. Check the links and rules each October.

The Snowpack section draws snow depth at a station, from the last bare ground to now, and splits today's snow at a day you pick. `public/snowpack.js` holds the sums and drawings. The page asks SNOTEL for the season's daily depths when a spot is opened; without them it draws the last 8 days. Snow that was there on a day can only settle or melt, so what lies above the lowest depth since then is newer. Below the drawing are the problems on the avalanche center's current list, each with a general sketch. No source here measures layers, so never draw one in the measured column.

"Local forecasters" links to people and local offices who write the forecast themselves. `public/forecasters.js` lists each one with the places it covers. It holds links and our own one-line descriptions only, never their words or numbers, and a place nobody covers has no row. On touring spots the links are under "Read more". Open every link each October, and take out anyone who has stopped writing.

Estimated layers is a separate, dashed box. `estimate()` finds the old surfaces that later storms buried, and names what the weather then can form: rain, thaw and freeze (crusts), or air that was cold for the depth or swung widely (facets). `stack()` settles each day's snow to the measured depth to place them. It is an estimate from one station: it misses surface hoar and wind, and says nothing about stability. On 2026-12-27 it found 4 of 7 dated layers that forecasters had described near its stations, within about 2 days: the misses were the December 15 crust at Stevens Pass and the December 23 layers at Stevens and Snoqualmie.

## Snowpack tab

The Snowpack tab is `pit/`, a page of its own with the site's tab bar. It starts with a map, a search and your location (`pick.mjs`), and the map's Snowpack layer leads to it too. `pit/#LAT,LON` builds a snowpack for flat ground and 8 aspects at any point in the western US, western Canada and Alaska. It uses none of our refresh or its Open-Meteo calls: the reader's browser asks for everything (`weather.mjs`) and runs the model itself, in two workers (`worker.mjs`). The tab bar is written in both `index.html` files, so change them together.

- **Name:** the model is SNOWPACK, by SLF. The page credits it and says that this tab is not an SLF product. Keep both.
- **Report:** `view.mjs` turns the model's output into one plain object, `make()`, and draws it, `side()`. A stored report can be drawn again with `open()` in `page.mjs`, without the model. `center.mjs` finds the avalanche center and its problems.
- **What a skier adds:** `add.mjs` is the form and `seen.mjs` says what it holds: depth, layers, wind, signs and a note for each aspect. It is kept on the device by point. It is shown beside the model, labeled as theirs, and changes nothing the model says, because the test results are only for the model. Layers more than 2 days old are listed but not drawn. Never let it say that a slope is fine.

- **Model:** SNOWPACK by SLF (LGPL 3.0), compiled for browsers. `snowpack/build.sh` builds it again from a pinned commit with our small patch. Keep `SOURCE.md` and the license beside it.
- **Weather:** ECMWF's 9 km hourly model since October 1, from Open-Meteo. Its normal address goes back about 90 days. After that the page asks its archive, `historical-forecast-api.open-meteo.com`.
- **Snow and temperature:** `forcing.mjs` joins the daily map from `local.mjs` with up to 3 SNOTEL stations within 25 km. They say how much fell, and the weather model says when. `stations.json` lists the stations. A station's total for a day is read at the end of it, so that day's snow is its total less the day before's: at 151 station winters that matches ECMWF's days with a correlation of 0.77, against 0.31 one day later. Snow a station reports on a dry day waits for wet hours, because drizzle on sunny days stops SNOWPACK. The air takes the stations' daily temperature in full, moved 5 C per km: with one station left out, that missed by 1.3 C, against 2.4 C for ECMWF alone, which runs 1.6 C too cold at stations.
- **Daily amounts for a point:** `local.mjs` gives daily rain and snow shaped like one station at the point. `map()` in `weather.mjs` counts it as a gauge 2 km away and raises PRISM by 12%, because alone it left tuning pits 16% too shallow.
  - Lower 48: PRISM, a map drawn from gauges, through ACIS, with 4% more per 100 m above its cell. `noaa()` reads NOAA's 1 km estimate of the snow on the ground, and `mix()` moves the winter's snow 30% of the way to it. The page uses neither: on 1,405 pits NOAA's depth missed by 29% and ours by 18%, and mixing them did not help. PRISM's terms ask for its name, address and the day it was read.
  - Canada: the average of ECMWF, ICON, GFS and Canada's 2.5 km HRDPS, with the same 4%.
  - Austria: SPARTACUS, not tested. Everywhere else the page keeps ECMWF alone. An average did worse at Swiss stations and no better at Alaska's.
  - Tried and left out: the province's stations in British Columbia, and snow depth stations in Switzerland, Japan and the Northeast.
- **Alaska near a station:** `pillow()` in `local.mjs` compares the snow water on the nearest station's pillow with what a simple reckoning leaves there, and gives a factor for the winter's rain and snow. At 13 stations hidden in turn over three winters, the typical miss in snow water went from 39% to 21% (124 readings). In pits near a station the typical miss in depth went from 30% to 27% (47 pits) and from 134% to 68% (19 other pits). Depth there stays poor. `gaugesFor()` in `weather.mjs` uses it in Alaska only.
- **Rain or snow:** `phase.mjs` gives the share of a storm that falls as snow from the air temperature, the weather model's own snow share and the height of the point. Learned on winters 2020-21 and 2021-22. `forcing.mjs` puts a day's rain in its least snowy and warmest hours, so a storm that starts wet leaves a crust. The scores with PRISM and the new rule also have 9% more water, for snow the gauges miss, and slower melt.
- **How close the snow water comes** at hand surveys of winters that nothing was chosen on, each scored once (typical miss, then average miss capped at 100%):

  | | Lower 48, 2023-24 | Lower 48, 2024-25 | British Columbia, 2025-26 |
  |---|---|---|---|
  | Surveys | 570 | 609 | 208 |
  | ECMWF alone, snow by temperature | 26%, 30% | 27%, 31% | 35%, 41% |
  | PRISM, snow by temperature | 19%, 26% | 21%, 29% | |
  | PRISM, new rule | 17%, 22% | 18%, 25% | |
  | PRISM, new rule, 30% NOAA | | 17%, 23% | |
  | Four models, new rule | | | 21%, 27% |

  NOAA's estimate takes in SNOTEL stations and may take in some of these surveys, so its row may be a little kind.
- **Layer names and hardness:** `observer.mjs` turns SNOWPACK's numbers for each layer into the grain type, hardness and grain size an observer would most likely write. It was fitted on 1,189 pits. SNOWPACK calls about twice as much of the snow facets as pits do, and its hardness is off by more than a step. Fit it again after any change to the model or its inputs.
- **Crusts:** pits mark a crust in about 1 in 10 of the places where SNOWPACK has one, and theirs are a few cm thick, so `observe()` keeps one 3 cm crust from each block of model crust. Chosen on the 1,189 pits (66.4% of layer types matched with a 2 cm crust and 65.6% with 4 cm, against 63.7% before). On the 648 pits kept aside, scored a second time, layer types went from 59.4% to 63.0%, facets at the base from 62.8% to 71.8% and hardness from 0.77 to 0.79 steps off, because crusts are now drawn at least 3.5 (one finger to pencil) hard.
- **Weak layers:** `surfaces.mjs` lists every old surface that later snow buried and scores it from daily snow, rain and temperature. The weights come from the layers observers marked in 2,635 pits. `weak()` in `layers.mjs` finds each one in the profile by the age of the snow, moves up those with coarse grains under light snow by adding ln(grain size) - ln(slab density) to the score, and lists three. Surfaces within three quarters of the tolerance count together: on 2,066 pits that took the first pick from 68% to 72%, and through the whole model from 66% to 69% on 299 pits and from 69% to 70% on the 1,145 kept aside. The grain and slab term has nothing fitted in it. With stations and winters rotated out on 2,426 pits the first pick was right in 68%, against 67% with the terms for age gap and soft snow it replaced. SNOWPACK's shear strength, stability indexes and critical crack length, the [Swiss instability model](https://github.com/bertjebertjek/random-forest-model-for-the-assessment-of-snow-instability), and small networks trained first on simulated snow gave nothing more. More pits did not help, and decision trees helped only while the test told them the true snow depth. Three catch more than two, at the price of more false alarms, which is what Caleb asked for. Surface hoar nights, wind, humidity, sun and tree models added nothing.
- **Forecasters' problems:** below the layers the page lists the avalanche problems from the center's own forecast for that point, read by the browser through `avalanche.js`. The model takes nothing from them, and the page says to go by them where the two differ.
- **Sunny slopes:** `tilt()` in `model.mjs` runs southeast to southwest slopes at half their steepness. On 357 pits there, 61.2% of layer types matched against 60.3% at the real steepness (gain of 0.5 to 1.6 points), with the same depth. Flat ground gained 1.6 points but lost crusts. Cutting the sun to 60% gained 1.8 but made the depth worse by 4 points.
- **Thin snow:** the model left it too thin, so `stretch()` in `layers.mjs` thickens the finished layers by up to a third, less with depth and not at all from 125 cm. It took the typical miss from 18% to 17% on 1,488 pits it was fitted on, and from 22% to 20% on 171 hand-measured surveys it was not.
- **The ground:** `terrain.mjs` reads height, steepness and aspect from [Mapterhorn](https://mapterhorn.com/) tiles at zoom 13, about 7 m a pixel. They hold open government data, mostly laser scans, and the 30 m Copernicus map where there is none. It is free with a credit linking to its attribution page, which many of the countries' licenses need, so keep that link on every page that uses it. When it does not answer, or a browser changes the colors a page reads, `ground()` in `weather.mjs` uses the old 90 m grid. Checked on December 28, 2026 against the steepness and aspect written at pits whose written height fits the map. The widths, 20 m for steepness and 50 m for aspect, were picked on 3,995 pits, and these 3,983 were kept aside:

  | | Steepness, typical miss | Pits of 30° or more shown as 30° or more | Aspect, typical miss |
  |---|---|---|---|
  | Western US (1,912): 90 m grid | 7.1° | 23% | 23° |
  | Western US: now | 3.9° | 56% | 18° |
  | All (3,983): 90 m grid | 7.4° | 21% | 23° |
  | All: now | 5.0° | 46% | 20° |

  Written positions can be 100 m off and aspect is written to the nearest 45°, so part of each miss is the pit's. It still reads steep ground too gentle, so never use it to say that a slope is under 30°.
- **Which way depth is measured:** SNOWPACK writes heights straight down (it divides by the cosine of the slope). SnowPilot's files have no field for it, and only one of the notes in them says square to the slope. If pits were square to the slope, their depth against the model would shrink with the cosine of the angle. On 1,944 pits the fitted power of the cosine is 0.01 (-0.30 to 0.34), where 0 is straight down and 1 is square, so most look straight down, though steeper pits may also simply be dug in deeper or thinner spots. If all were square, the depth miss on 471 pits kept aside would be 28% instead of 22%, and with `stretch()` 21% instead of 16%. Layer types and weak layers are compared by their share of the depth, so they do not change, and the 171 hand surveys are probed straight down.
- **Where it is offered:** `places.mjs` holds the places and what the page says about each. `maps.js` has the same limits. Every place outside the lower 48 was scored once, on pits picked at random, before the two changes above:

  | | Pits | Depth, typical miss | Layer types | First weak layer | 60% of the way down |
  |---|---|---|---|---|---|
  | Interior British Columbia | 80 | 27% | 60% | 51% | 26% |
  | Canadian Rockies | 80 | 27% | 67% | 65% | 44% |
  | Coastal and northern British Columbia | 80 | 30% | 54% | 38% | 45% |
  | Alaska | 80 | 43% | 49% | 45% | 42% |

  The Alps, Scandinavia, Iceland, Japan, the East and the Southern Hemisphere were tried too. The first weak layer was no better than the guess there, so the map does not offer them.
- **Professionals' reports:** in 28 published reports that give a date, a place and the depth of the layer they worried about, the first pick was at that depth in 13, one of three in 19. The fixed guess got 3, and three fixed depths 15.
- **Extreme cold:** `T_CRAZY_MIN` in `model.mjs` stops SNOWPACK from giving up when a clear night near -35 C cools the snow surface past its own limit.
- **Not handled:** wind loading, shade from terrain and trees, and past avalanches.
- **Safety:** it is an estimate and says so first, links to the avalanche center for that point, gives no rating and never says a slope is safe. How it did against 1,145 real pits, scored once on winters and places it wasn't set up on, is in `tested.mjs`. Those pits are now used, so a later change needs new ones for a fair score. Change the model or its inputs only if it does better on pits it wasn't tuned on.

## Saved reports and routes

- **Saved:** a saved report is a frozen copy of what the page showed, about 25 KB, because the model and the weather change. `saved.mjs` keeps it on the device and in the account (ACCOUNTS.md), and `shelf.mjs` draws the save box and the list.
- **Routes:** `pit/route.html` takes a line drawn on the map or a GPX file, up to 16 km. `choose()` in `path.mjs` picks up to 5 points and the page says why each was picked. People can remove, move and add points, 8 at most.
- **How points are picked:** steep ground the line crosses, and steep ground within 600 m above it that faces it, at least 20° up from the line, with no ridge between. It is grouped by aspect and 250 m of height. The groups that touch the most of the line come first, and the highest part of the line is added when nothing stands for it.
- **Steep means 25° or more on the map**, because it reads too gentle. `path.mjs` takes heights from `terrain.mjs`, with four heights 20 m apart for steepness and 50 m apart for aspect in place of its fitted plane, which would be slow at thousands of places. A 15 km line takes about 0.2 s after its tiles load. Against 5 m elevation data (3DEP) at 12 places in the western US, the 25° limit found 99% of the ground of 30° or more, against 92% with the AWS tiles used before, and 67% of what it found was really 30° or more. The two maps share some of the same laser scans, so that says little about real slopes. Against slopes written down at 1,912 western pits, 44% of those of 30° or more still read under 30°. The page must never say a slope is under 30°.
- **Long slides:** `longer()` counts how much of the line has steep ground facing it within 1.5 km and at least 18° up, the angle autoATES uses for rare avalanches. The page only says how much. On 2 km valley lines at 12 western places that was nearly the whole line, and picking points by it moved them to far slopes, so `choose()` keeps 600 m and 20°.
- **Requests:** hourly weather and stations are asked once for the whole route, at its middle, and the daily rain and snow map once a point. The reader's browser asks for everything.
- **What a route must not do:** color, rank or score a point, or say one is safe. Finding no steep ground is not the same as there being none.

## Without signal

`public/sw.js` keeps the page, your region, your favorites' regions and anything you opened. The internet always comes first: the saved copy is used when it fails, or takes over 4 seconds. The page then says how old the forecast is, in large type. Avalanche ratings go when they expire, by the phone's own clock. The same file shows storm alerts. The account, alerts and widget pages are never saved.

## What actually fell

`fell.mjs` writes `data/fell-REGION.json` on every refresh: hourly depth, water, temperature and wind for the last week at the SNOTEL stations near each place, beside the forecast for the same hours. That forecast is the last one made before each station day began, kept in `hourly/DAY.json` on the `history` branch at the station's height. `public/fell.js` does the sums, for the refresh and the page. Opening a place also asks its stations directly for newer hours. None of this uses Open-Meteo's limit.

## This winter beside last winter

`season.mjs` writes `data/season-REGION.json` for ski areas with a SNOTEL station nearby: inches of water in the snow for each day from October 1 to June 30, this winter and last, and the station's median, which the page calls normal. `public/season.js` draws it inside "Snow on the ground". The stations are asked about twice a day, in three requests. In between, a refresh takes back the files already online by itself, so the workflow does not list them. Newer stations have no median, and the page says so.

## Chain controls

`public/roads.js` shows California's chain controls on ski area pages in Tahoe and the rest of California. The phone reads Caltrans' [free files](https://cwwp2.dot.ca.gov/documentation/cc/cc.htm) itself, one for each district, when the page opens and every 5 minutes while it is seen. Nothing passes through our refresh, which could be 3 hours old. Each file is up to about 215 KB.

- `PLACES` lists the roads to each ski area by the state's own mile numbers. A new ski area in California needs a line there, and a test fails without one.
- It never says a road is open. R-0 always comes with "Confirm with Caltrans", because on December 27, 2026 Caltrans' [road page](https://roads.dot.ca.gov/) still required chains on US-50 and SR-267 while these files said R-0.
- A status it does not know is never counted as R-0. Notices for trucks only are left out.
- No status shows when the state's file is over 2 hours old, or when nothing in a district's file has changed for 45 days. That is so for China Peak, whose file has not changed since May 2020.
- [QuickMap](https://quickmap.dot.ca.gov/) is the state's official live map. On December 27, 2026 its 133 other posted checkpoints matched these files exactly, and it was current for China Peak too. Its data cannot be read by a page on another site, so we link to it. X charges for reading posts, so its accounts are only linked.

## iPhone widget for friends

`public/widget/` holds a setup page and a script for the free [Scriptable](https://scriptable.app) app. The page is served at `/widget/`. The script reads the published `data/` files, so changes to their fields need a matching change in `public/widget/snow-forecast.js`.

The setup page also has a route for people with a paid Claude plan. They copy `claude-request.txt`, which holds a request to Claude and the whole code of the Claude widget. When that widget's code changes, replace the code in this file too. For favorites, the setup page takes the `clock` row out of `updates` in the copied text, because Claude's own check cannot read the stars and refuses the row.
