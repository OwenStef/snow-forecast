# Outside projects, methods and data that could help

**December 28, 2026.** Twelve searches covered snow density, forecast correction, new weather models, past-forecast archives, GitHub, ski area data, snowpack, agencies, hobby projects, other countries, site features, and wind and temperature. **Nothing here had been tested on this site when it was written.** Parts of numbers 1, 2 and 3 were tested later that day, and none passed: [past-winters](past-winters/results.md). Skill numbers are the authors' own.

"Checked" means the repo, data listing or page was opened and read a second time on December 28. The rest comes from one reading. "No license" means ideas can be used, but don't copy the code without asking.

## Worth trying first

### 1. Real forecasts from past winters, one to seven days ahead

Our tests of days 2 to 7 have rested on one autumn, because the Open-Meteo files we use keep single runs for about 3 months. These go back further:

| Source | What it holds | From | Status |
|---|---|---|---|
| [Open-Meteo Previous Runs](https://open-meteo.com/en/docs/previous-runs-api) | Most models, lined up 1 to 7 days ahead: temperature, water, snowfall, wind, humidity | January 2024 for most models, later for some | Its page was checked, but no request was made. No key. It probably shares the normal call limits, so spread the requests out |
| [NBM maps on Amazon](https://noaa-nbm-pds.s3.amazonaws.com/) | One small map per variable and hour: 24, 48 and 72 hour snow at seven likelihoods, snow ratio, snow level | May 2020 | Checked for January 15, 2022. The 2025 and 2026 folders have 6-hour snow only |
| [GEFS at dynamical.org](https://dynamical.org/catalog/noaa-gefs-forecast-35-day/) | 31 runs a day of NOAA's global ensemble. Temperature and water, no snowfall. CC BY 4.0 | October 2020 | Page checked. Coarse grid |
| [HRRR at dynamical.org](https://registry.opendata.aws/dynamical-noaa-hrrr/) | 48 hours ahead | July 2018 | Already used here for its early hours (`weather-models/`), not for day 2 |
| [WeatherBench 2](https://github.com/google-research/weatherbench2) | ECMWF, 10 days ahead, temperature and water, 0.25° | 2016 to 2022 | One reading |

- **What it could settle now:** weights for days 2 to 4 in British Columbia and Alaska, weights for days 5 to 7, and storm odds. All of these were left waiting for more storms.
- **Keep the test fair.** Parts of winters 2023-24 to 2025-26 were already used here, mostly with each model's first hours. The snow total weights have not used 2020-21 to 2022-23. Models change between winters, so check each year by itself.
- To read the dynamical.org files from Node: [icechunk-js](https://github.com/EarthyScience/icechunk-js) (MIT, checked, not tried).

### 2. PowderBench's truth data and its best entry

We already compare ourselves with [PowderBench](https://github.com/andrewnakas/powderbench) (`powderbench/`). Two more parts are useful:

- **[Its measured snow](https://huggingface.co/datasets/nakas/powderbench-truth)** (page checked): 12 million station days, 8.5 MB, quality checked. SNOTEL, California and BC stations from 2015, observers from 2016, the Alps from 2000, Japan and the Nordics from 2020. Each source keeps its own license.
- **[deep-powder](https://github.com/andrewnakas/deep-powder)** (MIT, checked): the closest of all on the average day at western stations in our own comparison. [Its method page](https://github.com/andrewnakas/deep-powder/blob/main/docs/METHOD.md) lists what helped and what didn't. Two parts are simple enough to try alone: **setting a day to zero when the chance of any snow is low**, and training on the mean, because the median runs low on big days.
- Our weakness there is the average day, not the big one. deep-powder predicts what a depth sensor will show, so part of its lead is settling, not weather.

### 3. A better way to work out storm odds

- **[snowcast](https://github.com/trippuroskie/snowcast)** (MIT, checked) turns six models into odds with one small formula, called EMOS: a bell curve cut off at zero, whose center and width follow the models' average and spread, with one factor per resort.
- **Its result:** weekly snow water at five Utah resorts, 228 resort-weeks, each season left out in turn. Its error score was 0.370, against 0.451 for the raw models and 0.637 for NBM. Its 10 to 90% range held 86% of weeks. Machine learning did not beat it.
- **Why it is new here:** our one odds correction failed because it could not fix low chances (`forecast-backtest/results.md`). This one uses how much the models disagree. It has only been shown for weeks and water, so try it on single days and inches.
- **Also:** [isodistrreg](https://github.com/AlexanderHenzi/isodistrreg) makes odds from one forecast and its own history, with nothing to tune. Tested by its authors on rain in Frankfurt.

### 4. Finer regional models outside the lower 48

Already in the free Open-Meteo files, and up to date when checked on December 28:

| Region | Models | How far ahead |
|---|---|---|
| Western Canada | `cmc_gem_hrdps` (2.5 km), `cmc_gem_hrdps_west` | 2 days |
| Alps | `meteoswiss_icon_ch1`, `meteoswiss_icon_ch2`, `italia_meteo_arpae_icon_2i` | 33 hours, 5 days, 3 days |
| Japan | `jma_msm` | up to 3 days (a daytime run held 39 hours) |
| Norway and Sweden | `metno_nordic_pp` | 2.5 days |

- HRDPS already feeds the Snowpack tab in Canada. None of these is in the snow average.
- At the normal address each one adds calls, so this fits best after those regions move to Open-Meteo's own program (`forecast-source.md`).
- NOAA's new 3 km model, RRFS, was [tested here](terrain-wind/results.md) and did not help water. NOAA planned to retire NAM, SREF and HREF in favor of it, and Open-Meteo's NAM files stop on November 3, 2026.

### 5. Say how much will be on the ground in the morning

- **[vail-snow-forecaster](https://github.com/CNWPhoto/vail-snow-forecaster)** (no license, checked) adds a settling step. At seven SNOTEL stations it predicted the next morning's change in depth within 1.57 inches on snow days, against 2.54 without settling. About two thirds of the new depth was left the next morning.
- **Here:** settling is one likely reason our totals sit 29% above depth sensors (`powderbench/`). It would make that comparison fairer, and could become a second number, such as "10 in falls, about 7 in by morning". Refit it on our own stations.

### 6. Show the snow line as a range

- Along the California coast and Sierra, forecasts of the snow level in big Pacific storms were off by about 340 m (1,100 ft) within a day, and 700 to 800 m (2,300 to 2,600 ft) beyond six days ([CW3E summary](https://cw3e.ucsd.edu/cw3e-publication-notice-skill-of-rain-snow-level-forecasts-for-landfalling-atmospheric-rivers-a-multi-model-model-assessment-using-californias-network-of-vertically-profiling-radars/), checked).
- We draw one line. A band that widens with time would be more honest. Measure our own miss first.
- On windward Sierra slopes the line sits [about 170 m lower than out in front of the range](https://www.atmos.albany.edu/facstaff/jminder/research/minder_kingsmill_2013.pdf) (one reading).

## Snow density: useful, but less new than it looks

Nearly every search found the University of Utah's work first. An earlier check already compared it with our rule:

| Rule | Average miss, inches of snow per inch of water |
|---|---|
| Utah's best model, a random forest | 2.94 |
| Utah's temperature and wind formula | 3.25 to 3.27 |
| Our rule (earlier check, December 27) | about 3.5 to 3.6 |
| Weather Service forecast grid | 3.82 |
| Flat 12 to 1 | 4.01 |
| Kuchera | 4.84 |

The Utah and Weather Service rows are from [Veals and others, 2025](https://repository.library.noaa.gov/view/noaa/71982). Our row comes from a separate check, so compare it loosely.

- "Fluffiness from the air higher up", the same idea, was a near miss in `terrain-wind/results.md`. The gain left is small, and our too-fluffy snow partly hides too little water. **Fix both together or neither.**
- **[Veals_etal_2025](https://github.com/pveals/Veals_etal_2025)** (no license, checked): trained models and measured snow and water at Alta (7,416 half-day rows), the Central Sierra Snow Lab (185) and one more site (614). Ask the authors before publishing anything built on it.
- **[utahrfslr](https://github.com/mdpletcher/utahrfslr)** (no license, checked): the same for the whole lower 48, with a trained model and the Weather Service's own methods in code.
- **NBM's snow ratio** is in its [live files](https://noaa-nbm-grib2-pds.s3.amazonaws.com/) (checked, seen out to day 7). We tested NBM's inches, not its ratio on our water.
- **More measured snow:** [Central Sierra Snow Lab, daily, 1971 to 2025](https://datadryad.org/dataset/doi:10.6078/D1941T), and [41 Swiss stations, 2016 to 2022](https://envidat.ch/dataset/40c9f88b-e31c-40d9-95ed-3ea186807c96). Licenses not confirmed.

## Independent evidence for what we already do

- **[rove-snow](https://github.com/ChufanS008/rove-snow)** (MIT, checked): much like ours, tested on two winters at 117 SNOTEL stations. It also dropped regional snow ratios, 700 hPa temperature and wind, and station corrections, because none helped.
  - It does three things we don't: ignores each model's background drizzle (0.01 inch an hour on days 1 to 5), lowers totals with distance (5% on days 1 to 3, 25% by day 7), and uses mid-mountain because summit height ran 18 to 23% high.
  - The first two aim at the average day, which is our weak spot. Days 5 to 7 matter most, because we use an equal average there.
- **vail-snow-forecaster** also found that wet bulb tells rain from snow far better than air temperature, that its total only ties NBM, and that big days come out low.
- **[A 2026 Davos preprint](https://egusphere.copernicus.org/preprints/2026/egusphere-2026-3913/)** (one reading): three days of new snow told unstable days about as well as SNOWPACK's stability numbers. A reason not to add a stability score.

## Records of lifts and ski areas

All four are public repos that save their own history. None states a license, so use them for private testing or ask first.

| Project | What it saves |
|---|---|
| [winter-park-lift-history](https://github.com/jonesgpt001-wq/winter-park-lift-history) | Every Winter Park lift, about hourly. A possible new mountain for the lift hold chances |
| [ski-lift-status](https://github.com/howreyf/ski-lift-status) | Lifts and runs at 14 Japanese ski areas, daily |
| [liftradar](https://github.com/LiftRadarEu/liftradar) | Open lifts, runs and snow depth in the Alps, three times a day |
| [japan-snowfall](https://github.com/billcchung/japan-snowfall) | Season snowfall for 40 Japanese ski areas, from the weather agency's stations, mostly in valleys |

- [Liftie](https://github.com/pirxpilot/liftie) (BSD, checked) reads many ski areas' lift status, including "hold". It keeps no history.
- [openskistats](https://github.com/dhimmel/openskistats) (BSD code, OpenStreetMap data) works out which way each ski area's runs face.
- [Ski areas' own reports of new snow ran 15 to 20% above a government estimate](https://www.aeaweb.org/research/when-do-ski-resorts-exaggerate-new-snowfall) in 2004 to 2008, more on weekends. A reason to keep them out of the grading.

## Pieces for the site

| Idea | Project | Note |
|---|---|---|
| Contour lines on any map, worldwide | [maplibre-contour](https://github.com/onthegomap/maplibre-contour) (BSD, checked) | Works from height tiles like the ones we use. Needs MapLibre, a heavier map library than ours |
| Draw model snow as a smooth map layer | [weather-map-layer](https://github.com/open-meteo/weather-map-layer) (GPL 2.0, checked) | Reads Open-Meteo's free files in the browser. Its authors say it isn't ready for production |
| When spring snow softens, by aspect | [CornCast](https://shanecunneff.github.io/CornCast/) (no code shared) | Describes its steps, but reports only one field check. State times and temperatures, never that a slope is good |
| Wildfire smoke | [Study of smoke forecasts](https://arxiv.org/abs/2409.05866) | No forecast beat a simple guess at the worst days, so don't promise much |

## Check these on our own site

- **NOAA's storm chance maps.** NOAA moved its winter storm odds to [a new portal](https://www.wpc.ncep.noaa.gov/Prob_Precip/) around November 30, 2026 ([notice](https://www.weather.gov/media/notification/pdf_2026/scn26-96_PWPF_PQPF_Switching_to_PPP.pdf), checked). It doesn't name the map service our Big storms layer uses. Confirm the layer still shows current dates.
- **SNOTEL temperatures.** Some sensors have [a known error that the Agriculture Department is still correcting](https://www.nrcs.usda.gov/resources/guides-and-instructions/air-temperature-bias-correction) (checked). One study says about 1.5 degrees. Our highs, lows and snowpack page lean on these stations. The highs and lows also held at 602 other stations, so the risk there looks small.

## Looked at and left out

- **AI weather models you run yourself** (Aurora, StormCast, NeuralGCM): need a graphics processor.
- **Google WeatherNext 3:** needs a form and a Google account. Version 2 is in Open-Meteo's files.
- **CW3E's West-WRF** and its AI version: promising in California, but no public live feed.
- **Heavy snow and wind models** (CHM, SnowModel, WindNinja, DEVINE): too big for a free job, and terrain added little to gusts in our own test.
- **CAIC and NWAC station data:** their terms bar robots or need written consent.
- **Avalanche danger or slope rating models:** against this project's rules.
- **SnowCast Showdown, water supply contests:** about spring runoff, not storms.

## Not covered well

- Czech, Polish, Slovenian and Russian projects, and Codeberg.
- UBC, Desert Research Institute, Montana State and Colorado State.
- Flat light, cloud below the summit, and valley inversions: nothing usable with numbers turned up.
- No current table of which model is best at which day ahead in western mountains was found. Number 1 above is how to make one.
