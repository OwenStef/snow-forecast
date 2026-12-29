# Moving the forecasts to Open-Meteo's own program

**Done December 29, 2026.** Every region uses the program (`OWN` in `own.mjs`), and the slower ones refresh more often while
it answers (`SOONER`).

## Why

- The normal address (`api.open-meteo.com`) allows 10,000 calls a day and 300,000 a month for free. When Tahoe was
  switched the site used about 9,480 a day, or about 294,000 in a 31-day month.
- The same software reads the files Open-Meteo publishes free on Amazon. Run locally, it has no such limit. The hosting
  is sponsored and could end, so the normal address stays as the fallback. Storm odds still use the normal address.

## What was tested

Each comparison asks both services for the same places and compares every hour of temperature, precipitation, wind and gusts.

| Region | Places | Date | Result |
|---|---|---|---|
| Tahoe | 16 | Dec 27 and 28 | All 11 models identical |
| Alberta | 6 | Dec 28 | All 11 models identical |
| Hokkaido | 10 | Dec 28 | All 9 models used there identical |
| Spain and Andorra | 7 | Dec 28 | All 9 models used there identical |
| Alaska | 3 | Dec 29 | All 9 models with a forecast there identical (NBM and HRRR don't reach Alaska) |

- On December 27, ten models matched at first and ECMWF AI matched when asked again minutes later (see the traps).
- Not compared: every other region.
- Speed on GitHub: all 464 places in 163 seconds, starting with an empty cache and downloading under 1 GB.
- Live use: all 15 scheduled Tahoe refreshes from December 27, 18:50 UTC to December 29, 15:16 UTC used the program. None fell back.
- Full trial on GitHub, December 29: all 33 regions came from the program with the normal address blocked. Fetching
  everything, weather alerts and stations included, took 4 minutes.

Traps:

- A model whose files are being replaced at that moment looks wrong. ECMWF AI did. Compare again a few minutes later.
- With one model in a request, its data has no model name at the end, so a careless comparison finds nothing and seems to pass.
- `static/meta.json` for ICON and GEM shows old dates because their files moved. Their forecasts were current.

## How often each model updates

From each model's `static/meta.json` in the Open-Meteo files on December 28. The delay is from the start of the run to when it was available.

| Model | New run every | Delay |
|---|---|---|
| NBM, HRRR (lower 48 and southern Canada only) | 1 hour | about 1.5 hours |
| ECMWF | 6 hours | 7.2 hours |
| ECMWF AI | 6 hours | 5.7 hours |
| GFS | 6 hours | 5.4 hours |
| UK Met | 6 hours | 6.9 hours |
| ARPEGE | 6 hours | 4.8 hours |
| JMA | 6 hours | 9.6 hours |
| CMA | 6 hours | 8.6 hours |
| ICON | 6 hours | not known, its file is out of date |
| GEM | 12 hours | not known, its file is out of date |

So refreshing more often than every 6 hours only helps where NBM and HRRR reach.

## How often each region refreshes

| Region | Before | Now |
|---|---|---|
| Western ski areas | 3 hours | 3 hours |
| East, Midwest, Canada | 6 hours | 3 hours |
| Backcountry in the lower 48 | 12 hours | 3 hours |
| Europe, Japan, Alaska backcountry | 12 hours | 6 hours |
| Alaska ski areas | 6 hours | 6 hours |

If the program fails, that refresh uses the normal address at the "before" schedule, which fits the free limit. Before adding
places, check that this fallback still fits (the sum in `places.mjs`).

Watch the National Weather Service: each US place costs about 3 requests there per refresh, so the faster schedule raises those from
about 4,500 to 8,000 a day (estimate). Its limit isn't published.
