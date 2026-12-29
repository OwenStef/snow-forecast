# What has been done so far

An overview for anyone joining, as of **December 28, 2026**. The site's own code and rules are explained in the [main README](../README.md). This folder holds the tests behind them, including the ones that failed, so nobody has to repeat them.

Most folders have the same parts: `PROTOCOL.md` (rules, most of them written before scoring), `results.md` or `results-*.txt` (what came out) and `scripts/`.

## Start here

| If you want to | Read |
|---|---|
| Find something to work on | [open-items.md](open-items.md), then "Still running" below |
| Make the forecasts better | [outside-projects.md](outside-projects.md): other people's projects, data and methods, ranked, with what to try first |
| Add snow data, avalanche ratings or road status | [data-sources.md](data-sources.md): addresses, terms and traps. [open-data/data-map.md](open-data/data-map.md): about 50 more sources, with what each allows |
| Know what already failed | "What was tested" below, and [early-tests.md](early-tests.md) for December 25 to 27 |

## What is on the site

| Area | What was built | Pull requests |
|---|---|---|
| Layout | Short answers that open in place, desktop layout, settings behind a cog, briefs on how each number is worked out | 1, 5, 14, 28, 31 |
| Finding places | Nearby towns and old names, season passes, Near me | 2, 8, 15 |
| Map | Radar, forecast snow, snow depth, warnings, storm odds, satellite, slope aspect, and lifts and runs. Terrain maps of each region and trail maps of each ski area: [ski-maps](ski-maps/README.md) | 10, 17, 25, 55, 61, 82 |
| Forecast numbers | Better weights for snow, gusts, highs and lows, snow level, snow type in words | 9, 16, 20, 35, 43, 44, 50, 59 |
| Lift holds | A chance or a warning at 13 ski areas, and two areas' own limits | 24, 30, 32 to 34, 37, 38, 41, 42, 48 |
| Backcountry | Touring spot links, station snowpack, local forecasters, cat and heli skiing | 4, 11, 19, 27 |
| Snowpack tab | A modeled snowpack for 8 aspects at any point in the areas it covers, saved reports and routes | 36, 39, 45 to 47, 49, 51 to 54, 56 to 58, 61, 63, 64, 68, 70 |
| The rest | Chain controls, last winter beside this one, fresher alerts, Bavaria's avalanche ratings, password reset | 12, 13, 21, 23, 29, 40 |
| Forecast source | Tahoe runs on Open-Meteo's own program, with checks | 3 |

## What was tested

| Folder | Question | Outcome |
|---|---|---|
| [early-tests.md](early-tests.md) | Which models are best, and do simple corrections help? The first tests, in the West, Alaska, Japan and Europe | **Used:** western weights and Alaska's 70% cut. Everything else failed |
| [forecast-backtest](forecast-backtest/results.md) | Are the model weights right in every region? | **Used** on day 1 in British Columbia and Alaska. The western weights held up on two unseen winters. Corrections to storm odds and to big, wet storms failed |
| [terrain-wind](terrain-wind/results.md) | Can terrain and station history make wind, temperature and snow closer? | **Used:** gust, high and low weights, and less snow near freezing in the Northeast, Mid-Atlantic, Midwest and eastern Canada. **Not used:** terrain in gusts, station corrections for snow, strong-gust boosts and others |
| [snowpack-correction](snowpack-correction.md) | Can measured snowpack correct snow totals? | **Not used.** No clear win. Worth one retest after this season |
| [wet-bulb-test](wet-bulb-test/results.md) | Does humidity tell rain from snow better? | **Used** for the snow level line only. It failed for snow totals |
| [snow-words](snow-words/results.md) | Can we say what the snow will feel like? | **Used** in the US without Alaska. No forecast is called blower |
| [wind-test](wind-test/results.md) | Which wind forecast is closer, and can it predict lift holds? | **Used:** [chances](wind-test/results-chance.md) and [warnings](wind-test/results-lifts.md) where records allow. [More mountains](wind-test/results-more-mountains.md) lists those that failed |
| [trail-openings](trail-openings/README.md) | Can a snow model on a skied base tell which trails stay shut after a storm? | **Not on the site.** The skied base adds little to snow and wind. Snow with wind passed at Whistler's upper lifts and bowls, not at Palisades, and one winter of trail records is too short for the other areas |
| [powderbench](powderbench/README.md) | How do we compare with other forecasts? | Over four weeks, western totals and big days were closer than most, but the average day was not. Snow outside the West ran too high, which led to pull request 59 |
| [pit-model](pit-model/PROTOCOL.md) | Can a snow model find layers by aspect? | **Used** in the Snowpack tab. On 1,145 pits kept aside, its first pick found 60% of marked weak layers, against 48% for the best fixed depth. On 233 NASA SnowEx pits it had never seen, 60% of layer types matched and the depth was 15% off. Layers are now named together, which ended week-old new snow under crusts. Of 139 dated layers near a listed one, half had a burial date within 2 days |
| [local-data](local-data/results.md) | What replaces SNOTEL where there is none, and does the pit model work elsewhere? | **Used:** PRISM in the lower 48, four weather models in western Canada. New grain types outside the lower 48, scored on 970 pits kept aside: the Snowpack tab now covers Scandinavia, the Alps, the Pyrenees, the Tatras, New Zealand, Australia and the southern Andes too. The layer order rule of pull request 68 was checked on 3,834 pits there. The sky heat change from snowpack-physics holds in the Alps and Finland, but it only helped pits in interior BC and the Rockies, because the weather model's nights are too cold elsewhere. What to do next is in its results |
| [lidar-check](lidar-check/results.md) | Is the modeled snow depth right on every slope? Checked against airborne lidar in four states | At Mores Creek, Idaho, the model missed by 16 cm on average, against 20 cm with the same snow on every slope. Elsewhere the misses were much larger. A correction for sun, height and wind shelter won on lidar but the parts that could be tested lost at 2,046 real pits: **not used** |
| [finer-terrain](finer-terrain/PROTOCOL.md) | Does a finer map read slopes better? | **Used** for the Snowpack tab, routes and the aspect layer. It still reads steep slopes as too gentle, so the site shows no steepness layer. In the one area with lidar it read far better: 95% of ground of 30° or more showed as that steep |
| [wind-snow](wind-snow/PROTOCOL.md) | Can wind tell which slopes are loaded? | **Not used.** Every version scored below the 0.70 set beforehand on the main test |
| [weather-models](weather-models/results-hrrr-analysis-winters.txt) | Which HRRR hours can be trusted for snow? | Hours 7 to 12 came closest to the gauges. The first hours miss a lot of mountain snow. Not used yet |
| [snow-science](snow-science/snow-science-for-better-forecasts.md) | What do published studies and forecasters say? | Reading, ranked ideas, and small tests |
| [forecaster-methods](forecaster-methods/README.md) | How do forecasters get from weather to layers, and do their rules hold in real pits? | Crusts follow aspect in the western US but hardly in the Alps or Norway. Facets sit beside 47 to 70% of crusts, depending on the region |
| [snowpack-physics](snowpack-physics/README.md) | Which physics does the snow model get wrong? | **Not used yet.** The page overstates heat from cloudy skies. Changing one number moved spring melt at 24 stations from 11 days early to 2, and halved the spring depth miss. Next: score it on pits |
| [professional-reports](professional-reports/README.md) | Do simple dry-spell rules find the weak layer? | **Not used.** Guessing the usual depth did better |
| [forecast-source.md](forecast-source.md) | Can the site stop depending on the daily call limit? | **Used** for Tahoe. The plan for the other regions is in the file |
| [feature-ideas](feature-ideas/ideas.md) | What do skiers wish for? | Most of the list is now built |
| [tester-kit](tester-kit/guide.md) | Where do first-time visitors get stuck? | The guide and browser driver used for simulated visitors |

## Still running

- **The physics of how a snowpack develops.** Being studied now, for the Snowpack tab. Nothing to read yet.
- **Snow near freezing in eastern Canada:** tested and ready in pull request 65. It waits for a new day because the daily call limit was nearly reached.
- **New snow pits.** 30,318 from Norway, Austria and nearby are cleaned and split, see [new-pits](new-pits/README.md). The snowpack model has not learned from them yet.
- **Other regions on Open-Meteo's own program,** after Tahoe's trial ends on December 29.

To do later:

- From December 31: score the December 28 to 30 storm with [wind-test/storm-check](wind-test/storm-check/README.md).
- With January to March 2027 storms: retest the near misses in `terrain-wind/results.md`, and run the PowderBench comparison again.
- `pit-model/locked-round3.json` lists 337 pits nobody has scored. Please don't use them for tuning.

## Before you use these files

- **The scripts show the method. Most won't run as they are.** They have paths from the machines they ran on and need data they download. `snowpack-correction.md` is the exception and has steps.
- **Some early results were replaced.** In `terrain-wind/`, the files with `fair` in the name replace the water and joint ones without it. In `pit-model/`, `results/` stops before the later rounds, and `PROTOCOL.md` has the newest numbers. In `local-data/`, `results-pits-elsewhere-final.txt` is from before pull requests 46, 47 and 56, and `elsewhere/weights.json` and `fitG.npz` (now `public/pit/far.mjs`) are a first version.
- **A winter that has been scored is no longer a fair test.** Each `PROTOCOL.md` says which ones were used.

## What was left out on purpose

This repo is public, so these are not in it. Ask the project owner if you need them.

| Left out | Why | Where it comes from |
|---|---|---|
| Snow pits (layers, places, observers) | Reuse terms not confirmed | [SnowPilot](https://snowpilot.org). The `locked` files here hold only pit numbers |
| Professionals' snowpack reports, and scripts built on them | They belong to their authors | Only the scores are here |
| New snow pits from regObs and LAWIS | They belong to their observers, and LAWIS names no license | [new-pits](new-pits/README.md) has the scripts and counts |
| Lift and trail status records | The archives state no licence | [ski-run-scraper](https://github.com/jacobschulman/ski-run-scraper), [tahoe-lift-rulebook](https://github.com/evmonaha880/tahoe-lift-rulebook), [sugarloaf](https://github.com/abkfenris/sugarloaf), [SundayRiverConditions](https://github.com/abkfenris/SundayRiverConditions) |
| Hourly drifting snow at Col du Lac Blanc, France | Terms not checked, and large | The CRYOBSCLIM observatory's files, read by `wind-snow/scripts/drift.py` |
| Lidar depth maps | Large. NASA asks only for a citation | `lidar-check/scripts/lid.py` and `else.py` fetch them with a free NASA Earthdata token |
| Station-day wind tables and terrain for 2,000 stations | Large | Made by `wind-test/scripts/` and `terrain-wind/scripts/wind/` |
| Preview pictures | Large, and the site itself is newer | |

## Data credits

Open-Meteo (CC BY 4.0) and the weather services behind it. NOAA HRRR data processed by dynamical.org (CC BY 4.0). USDA NRCS SNOTEL. NOAA NBM, NDFD, GHCN and SNODAS. CoCoRaHS (CC BY 4.0). Iowa Environmental Mesonet. PRISM Group, Oregon State University, https://prism.oregonstate.edu, read December 2026. SLF (CC BY 4.0). GeoSphere Austria (CC BY 4.0). Province of British Columbia (Open Government Licence - British Columbia). Mapterhorn terrain. Boise State CryoGARS lidar (doi 10.5067/DPFDH2M49DQG), Airborne Snow Observatory and SnowEx data, from NASA's NSIDC DAAC. ESA WorldCover. Each folder says which it used.
