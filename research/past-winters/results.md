# Past winters' forecasts as issued: results, December 28, 2026

Rules were fixed first, in `PROTOCOL.md`. **Nothing passed, so nothing on the site changes.** Two ideas came close enough to test again.

Winters: tuned on 2021-22, checked on 2020-21 and 2022-23. Percentages are against today's method; negative is better.
All of it uses three of the site's 11 models (ECMWF, GFS, NBM), because no free archive of the other eight reaches these winters.

| Question | Verdict | Why |
|---|---|---|
| 1. Western weights for days 2 to 4 in British Columbia | **No.** Equal weights stay | Better in the valleys, worse in the mountains |
| 2. Other weights for days 5 to 7 in the West | **No.** Equal weights stay | Big days got worse, or the gain was not there in 2022-23 |
| 2. Add ECMWF's ensemble average on days 5 to 7 | **Near miss** | Closer in both winters, but failed two conditions |
| 3. Call a day zero when the chance of any snow is low | **No** | Too small a gain on day 2, so the check winters were not opened |
| 4. Fit to the mean instead of the average miss | **No** | Average miss 7 to 8% higher at observers |
| 5. Storm odds from how much the models disagree | **Near miss** | The biggest gain of all, but it failed two conditions |

## 1. British Columbia, days 2 to 4

| Average miss in water, western ratios against equal | 2020-21 | 2022-23, November and December |
|---|---|---|
| Below 1,000 m | -4.8% | -2.2% |
| Above 1,000 m (85 stations) | **+1.4%** | **+3.1%** |
| SNOTEL north of 48 N | +0.8% | -0.2% |

This explains the earlier mixed result: most BC gauges are in valleys. NBM gets drier with each day ahead, and the ski areas are high.
The weights fitted on 2021-22 did the same.

## 2. Days 5 to 7 in the West
- **Western ratios:** SNOTEL miss +0.8% and +1.5%, and +4.6% and +2.2% on days of 0.5 in or more.
- **Fitted weights:** -0.7% and +0.4%, neither clear of luck.
- **ECMWF's ensemble average as a fourth model:** SNOTEL miss **-1.7%** and **-1.5%**, lower on each of the three days, and -2.7% and -2.5% on big days.
  It failed because totals moved 1.3 points further from measured in both winters (the limit was 1), and observers' inches were 0.4% worse in 2022-23.
  With 11 models already in the average, one more would do less.

## 3. Zero on days with little chance of snow
On the tuning winter, no limit from 5 to 40% met the conditions. On day 2 the miss fell by at most 0.5% at observers and 0.3% at SNOTEL. On day 5 it fell by up to 4.6% at
observers and 1.0% at SNOTEL. At SNOTEL, about 20% of the days set to zero showed 0.1 in or more of new water, against a limit of 3%. Snow pillows drift by that much, so that
condition was hard to meet, but the small gain on day 2 fails without it. So stray light snow is not what makes our average day worse in PowderBench.

## 4. Fit to the mean
At SNOTEL, totals came closer (from 20 to 11% low, and 23 to 15% low). At observers they went from 28 to 43% and 13 to 29% too high, and the squared miss rose 11 and 15%.

## 5. Storm odds
E1, a bell curve cut off at zero whose center follows the average and whose width follows the spread of the 81 runs:

| Squared error of the chance | 2020-21 | 2022-23 |
|---|---|---|
| Day 2, SNOTEL | -4.9% | -4.0% |
| Day 2, observers | -19.3% | -14.8% |
| Day 5, SNOTEL | -2.2% | -2.8% |
| Day 5, observers | -7.8% | -5.7% |

- **What it fixes:** high chances. On day 2 at observers, when today's method said about 88% for 1 in, it happened 42 and 55% of the time. When E1 said 87%, it happened 76 and 84%.
- **Why it failed:**
  - Where today's method says 5 to 40% for 1 in, E1 says more. That is right at SNOTEL (said 20%, now 25%, happened 46%) and wrong at observers (19%, 27%, 13%). The earlier correction failed on the same split.
  - The chance of 12 in or more on day 2 got 3.5% worse in 2020-21, both kinds of gauge together.
- **The disagreement matters.** With one fixed width, or a width taken from the average, most of the gain at SNOTEL is lost, and day 5 there gets worse than today. At observers, a width taken from the average did about as well (`why.py`, run after the verdict).
- Spread between the models (E2) and one factor per station (E3) both did worse than E1 on the tuning winter.

## Worth doing next
1. **Storm odds, E1,** with the site's real 11-model average, on January to March 2027 storms. Fix the numbers in `results-dry-days-and-odds.txt` first and don't refit on those storms.
   Decide beforehand which gauge counts for 1 in: SNOTEL and observers will keep pulling apart.
2. **ECMWF's ensemble average on days 5 to 7,** on the same storms. Open-Meteo has it as `ecmwf_ifs025_ensemble_mean`. It adds calls, so wait for the move to Open-Meteo's own program.

## Not settled
- **Alaska, days 2 to 4.** NBM isn't used there, which leaves two of the site's models in these archives.
- **The other eight models.** Open-Meteo's Previous Runs has them from January 2024. It was not used, to stay off the site's call limit.

## Limits
- **2022-23 is short for questions 1, 2 and 4:** November and December only. ECMWF's 2023 files kept refusing requests ("reduce your request rate"). Every candidate there already failed on 2020-21.
  For storm odds the winter is whole, but from January its average is GFS and NBM only.
- GFS starts in May 2021 in the archive, so in 2020-21 a run of NOAA's ensemble stands in.
- Every second day was used, and every fourth for the ensembles. Rain or snow came from one temperature forecast (GEFS) for all models.
- Winters 2020-21 to 2022-23 now count as used for these questions.

## If you use these archives
- **NBM's GRIB files store every other row backwards** (scanning mode 80). Read plainly, they put the forecast at the wrong place. That happened here at first, and was caught on the
  tuning winter, before any check winter was scored: day 1 matched SNOTEL at 0.51, and at 0.85 once fixed.
- WeatherBench 2 has gaps in the 24-hour water. The running total usually fills them.
- US observers measure in the morning, so their day ends about 14Z. SNOTEL's ends at midnight Pacific.

## Files
Run in this order, in one folder: `obs.py` (needs `places.json`, the site's places with `region`, `west`, `lat` and `lon`, and `obs/asws.json`, BC's station list, layer `WHSE_WATER_MANAGEMENT.SSL_SNOW_ASWS_STNS_SP` on openmaps.gov.bc.ca), `dl.py` (`hres`, `mean`, `ens`, `gefs`, `gfs`, `nbm`),
`terrain.py`, `table.py` (`M`, `E`), `align.py`, then `q124.py` and `q35.py`, each with `tune` and then `check`. Everything together takes about half an hour.

Credits: ECMWF forecasts from WeatherBench 2 (its ensemble files are free for research and education only, so use them for tests, not on the site). GEFS and GFS: NOAA data processed by dynamical.org (CC BY 4.0). NBM: NOAA. SNOTEL: USDA NRCS. GHCN-Daily: NOAA. British Columbia's snow stations: Open Government Licence - British Columbia.
