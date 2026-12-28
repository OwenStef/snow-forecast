# Moving the forecasts to Open-Meteo's own program

**In progress, December 28, 2026.** Tahoe is on the program. The other regions move after Tahoe's trial ends on
December 29, 17:49 UTC. Please don't change `OWN` or `SOONER` in `own.mjs` before then without saying so in an issue or
pull request.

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
| Alaska | 3 | Dec 28 | ECMWF, ECMWF AI and GFS identical. The rest not compared: the connection to the normal address timed out |

- On December 27, ten models matched at first and ECMWF AI matched when asked again minutes later (see the traps).
- Not compared: every other region.
- Speed on GitHub: all 464 places in 163 seconds, starting with an empty cache and downloading under 1 GB.
- Live use: all 7 scheduled Tahoe refreshes from December 27, 18:50 UTC to December 28, 13:51 UTC used the program. None fell back.
- Not tested: a real refresh with every region on the program.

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

## The plan from December 29

1. Check that no Tahoe refresh fell back. If one did, or the numbers don't match, stop and find out why.
2. Finish comparing Alaska.
3. Put every region in `OWN`, at today's schedule, and check one real refresh.
4. Set `SOONER`: 3 hours for the East, Midwest, Canada and the backcountry in the lower 48, and 6 hours for Europe, Japan
   and the Alaska backcountry. Alaska's ski areas stay at 6 hours and the western ski areas at 3.
5. Skip the 0.6 second wait per place in `fetch.mjs` when the program answered. It is there for the normal address's limit
   of 600 a minute. Refreshes took 3 to 10 minutes on December 27 and 28.

Watch the National Weather Service: each US place costs about 3 requests there per refresh, so step 4 raises those from
about 4,500 to 8,000 a day (estimate). Its limit isn't published.
