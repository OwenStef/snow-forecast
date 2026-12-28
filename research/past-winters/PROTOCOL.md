# Tests on past winters' forecasts as issued: rules fixed before any score was computed

Written December 28, 2026, from the "Worth trying first" list in `../outside-projects.md`. Nothing here had been scored when this was committed.

## Data
- **Forecasts as issued, 00Z runs**, every second day, November 1 to April 30, days 1 to 7 ahead. Day 1 runs from 06Z to 06Z the next day, and so on.
  For US observers, who mostly read in the morning, days run from 12Z to 12Z.
  - ECMWF's single run and its 50-run ensemble, from WeatherBench 2 (single run to the end of 2022, then ECMWF's open data from January 18, 2023, on a coarser grid).
  - NOAA's 31-run GEFS and GFS, from dynamical.org. Its GFS starts in May 2021, so in 2020-21 the GEFS control run stands in.
  - NBM, water, from NOAA's archive on Amazon.
- **Missing: 8 of the site's 11 models.** No free archive of them reaches these winters. Every "average" below is made of ECMWF, GFS and NBM only.
  So these tests can compare how those three should be weighted, and can test rules. They can't reproduce the site's own average.
- **Measured:** SNOTEL water (West, Alaska), British Columbia's snow stations, NOAA daily gauges, and observers who measure new snow in inches.
- No request goes to Open-Meteo.

## Winters
None of these was used before for snow totals or odds. Each is scored by itself.
- **Tune:** 2021-22 only.
- **Check:** 2020-21 and 2022-23, each opened once per question.

## 1. Weights for days 2 to 4 in British Columbia
Live: equal weights. Candidates: the western ratios (ECMWF 0.5, GFS 0.7, NBM 2), and weights fitted on 2021-22.
The earlier test passed at BC's gauges, mostly in valleys, and failed at US snow stations just south of the border.
Pass, in both check winters: average miss in water at least 1% lower at BC stations, with 90% of resampled days on its side; not higher at BC
stations above 1,000 m; not higher at SNOTEL stations north of 48 N; miss on days of 0.5 in or more not higher; total no more than 1 point further off.
Alaska can't be tested: NBM is not used there, and that leaves two of its models.

## 2. Weights for days 5 to 7 in the West
Live: equal weights. Candidates: the western ratios, weights fitted on 2021-22, and equal weights with ECMWF's ensemble average added as a fourth model.
Pass, in both check winters: average miss at least 1% lower with 90% of resampled days on its side, not higher on any one of the three days,
not higher on days of 0.5 in or more, total no more than 1 point further off, and the same direction at the observers in inches.

## 3. Call a day zero when the chance of any snow is low (deep-powder)
Chance of any snow: share of the runs (GEFS and ECMWF's ensemble) with 0.1 in or more of new snow. If it is under the limit, that day's total becomes 0.
Limits tried: 5, 10, 15, 20, 30 and 40%. The one with the lowest average miss in inches on 2021-22 that also meets the last two conditions is used.
Pass, in both check winters, on days 2 and 5, at observers (inches) and SNOTEL (snow water):
average miss at least 1% lower with 90% of resampled days on its side; total no more than 1 point further off;
of the days set to zero, fewer than 3% had 1 in or more (0.1 in of water).

## 4. Fit to the mean instead of the average miss (deep-powder)
The same three weights and one overall factor, fitted twice on 2021-22 at western stations, days 2 to 4: once for the lowest average miss (as the site's
weights were), once for the lowest squared miss, which aims at the mean.
Pass, in both check winters, against the first: squared miss at least 1% lower with 90% of resampled days on its side, miss on days of 0.5 in or more
at least 1% lower, average miss no more than 1% higher, total closer to measured. Then it earns a test with all 11 models.

## 5. Storm odds from how much the models disagree (snowcast, EMOS)
Live: the share of the ensemble's runs over the amount, after moving them so their average equals the site's.
Candidates, on single days, fitted on 2021-22 by lowest CRPS, days 2 and 5 separately:
- **E1:** a bell curve cut off at zero. Center = a + b x average. Width = c + d x spread of the runs.
- **E2:** the same, with spread taken between the three models and the two ensemble averages, as snowcast does.
- **E3:** the better of those with one factor per station, pulled toward 1. Only for places in the tuning winter, so it couldn't be used at a ski area
  without a station.
The simplest within 0.5% of the best is judged. Amounts: 1, 6 and 12 in (0.1, 0.6 and 1.2 in of water at SNOTEL).
Pass: the five conditions in `../forecast-backtest/PROTOCOL-odds.md`, with 2020-21 and 2022-23 as the two checks. In short: squared error of the chance at least 1% lower at both kinds of
gauge, a smaller gap where the site says 5 to 40%, no amount more than 1% worse, and under 5% when nearly no run has snow.

## If something passes
It still has 8 models missing, so it goes to a check with every model, on forecasts issued this fall and this winter, before anyone changes the site.
