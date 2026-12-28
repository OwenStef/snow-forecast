# Terrain and station history: results, December 28, 2026
Rules: `PROTOCOL.md`. Nothing on the site was changed.

| | Winter 2025-26 | Fall 2026, day before | Verdict |
|---|---|---|---|
| Terrain in the gust forecast, ~2,000 stations, against a simple recalibration (A1) | 5.21 to 5.08 mph (-2.5%) | 5.09 to 5.02 (-1.4%) | Fails the 5% rule; exposed stations no better |
| Correction borrowed from nearby stations | 4.77 (-8.4%) | 4.71 (-7.5%) | Passes; no gain at clear ridges |
| Station's own past | 3.56 (-32%) | 3.76 (-26%) | Largest gain; at 45+ mph the miss fell from 16.6 to 10.1 in fall |
| SNOTEL own past, water, against today | -5.3%, storm days -14% | day 1 -1.0%, days 2-3 -2 to -3%; storm days -7 to -8% | Winter check passed (7 of 7 months); fall gain is smaller |
| SNOTEL borrowed, against one factor for the West | -0.5% | -0.1 to -0.3% | Fails |
| RRFS added to water | none | -0.03 to -0.4%, could be luck | Fails |
| RRFS added to gust | none | -1.28% (-1.46 to -1.09) | Passes 1%; only -0.4% near ski areas |

- Terrain explained 4% of how stations differ (R2 0.04, ski-area groups held out).
- One ratio learned from 5 days of readings gave most of the gain (3.99 mph against 5.04).
- `wind-station-corrections.csv`: each station's ratio and slope. `snow-station-factors.csv`: each SNOTEL factor from winter 2024-25.
- Full output: `results-*.txt`. Code: `scripts/`.
- The 46 ski areas, the 5-day result and the distance table were worked out after the main results.

# Should the snow correction go into the site's totals? No, December 28, 2026
| Test (days measured or forecast big) | Result |
|---|---|
| Limit, when, where (picked on winter 2024-25) | No limit, every day, every station did best |
| Water at the station itself | 7 to 14% closer on storm days, days 1 to 3; 4 to 6%, days 4 to 7 |
| Water at another station within 5 km and 250 m | 5 to 10% closer on storm days. 5 to 10 km away it failed on day 1 |
| Inches of new snow, 34 observers within 5 km of a station, winter 2025-26, 6 in days | -3.8% (-7.6 to +0.3), all days +0.7%. Passes the rule as written |
| The same without Alta and Paradise (looked at afterwards) | **+1.2% (-3.8 to +6.8), all days +1.9%** |

It passes on paper, but the whole gain comes from two places with many big days, and only 14 of 28 places improved. Water gets closer; the inches the site shows do not, most likely because too little water and too fluffy snow partly cancel. So nothing was built. A real fix has to correct water and fluffiness together, as `forecast-backtest/results.md` also found.
A 10% limit looked steadier over all places but also gained about nothing without those two (-0.4%).
Files: `results-snow-limit.txt`, `results-snow-inches.txt`, `results-snow-days-4-to-7.txt`.

# Water and density corrected together: no, December 28, 2026
365 mountain observers. Built on winter 2024-25, scored in inches on 2025-26, groups of places held out.
- Simple formulas (scale, density power law, height, SNOTEL factor): 6 in days between +1.8% and -2.0%, and worse without the top two places. None picked.
- A small tree method scored 9.4% closer on 6 in days, but **that gain is false**. "Big day" meant measured *or today's forecast* at 6 in or more. When today's forecast is 3 to 6 in, such a day only counts if it snowed 6. The method learned that and pushed those forecasts up: from 4.0 to 5.0 in, where 3.9 was measured. Wrong calls of 6 in rose from 103 to 247 (right calls 190 to 217).
- Fitted without that rule, no version beat today's in big storms. The skill at calling 6 in is 0.364 today, and 0.337 to 0.348 for the versions.
- **For any later test:** never define storm days with only one of the forecasts being compared. Use the measurement, or either forecast, and count wrong calls.
- The same rule was used for the SNOTEL water result above. Rescored with days picked by the measurement or either forecast, the storm-day gain is smaller but real: 12% last winter and 5 to 7% this fall at the station (was 14% and 7 to 8%). Days 1 to 3 only; days 4 to 7 and the inches test were not rescored. `results-snow-water-fair.txt`, `results-snow-joint-fair.txt`.

## Gust weights: yes, in a pull request (Dec 28, 2026)

Question: should some models count more in the gust number?

- **First pick failed.** The tuning rule picked NBM counted 10 times. It was 3.5 to 5% closer everywhere, but told days of 45 mph less well last winter (skill 0.297 to 0.287), which breaks the rule set beforehand.
- **A gentler mix, fitted on Sept 26 to Nov 20, 2026, met every condition.** That was seen only after the first pick had failed, so it was given one more test with rules written first, on winter 2024-25, which no gust test had used.
- **That test passed.** 212,005 station-days in the western US: 4.8% closer (95% range 4.7 to 5.0), 3.1% within 12 miles of a ski area (2.8 to 3.5), 5.5% at exposed stations. Days of 45 mph or more: 2,910 right and 1,545 false, against 2,734 and 1,661.
- **Days ahead (Nov 21 to Dec 26, 2026):** 4.4% closer on day 1, 4.0% on day 2, 3.5% on day 3. Day 4 on was not tested, so it stays equal.
- **Nights** were not in the rules (they covered 6 AM to 6 PM). Checked afterwards on winter 2024-25: 5.1% closer, 3.0% near ski areas.
- Both averages still run far too low on the windiest days: 41 mph where stations measured 53.
- **Lift holds** keep the equal average (`wx.even`, `wx.steady`), because HOLDS and CHANCE were set on it.

Winter results use the models' first hours. Weights: NBM 2.7, HRRR 1.4, UK Met 1.1, ECMWF 0.8, CMA 0.8, ICON 0.6, GFS, GEM and ARPEGE 0.5.

## Night of December 28, 2026

Rules for every question were written before scoring, in PROTOCOL.md (questions 7 to 14).

**Built and merged**
- Highs and lows, western US (PR 43). Highs 15% closer last winter, 6 to 8% this fall (days 1 to 3) at 840 SNOTEL stations; 14 to 27% at 602 other stations. Lows 16% last winter, 8 to 10% this fall; 6 to 17% at the others.
- The same outside the West, only where it was closer in both seasons (PR 44). Highs: Northeast, Mid-Atlantic, Midwest, Alaska. Lows: Northeast, Mid-Atlantic, Midwest, British Columbia, Alberta. Gusts: Alberta, Alaska.

**Tested, not built**
- Raising strong gusts. When the site says 45 to 55 mph, stations measure 49; at 55 or more, 58 to 63. It only looks low on days picked because they were windy.
- Straight-line and tree mixes for gusts. 6 to 8% closer last winter, but no gain near ski areas this fall.
- One shared temperature for all models when turning water into snow. 1.7% closer overall, not on big days.
- More weight for some models on days 5 to 7 of snow. Won on tuning days, failed the check.
- Last week's misses at nearby stations. Under 1.5% for lows; for highs a fixed shift does as well.
- A narrower snow range. Today's lowest-to-highest range holds 71 to 81% of days in two winters; the new one held only 70% of the biggest storms.

**Best lead left: fluffiness from the air higher up.** 5% closer last winter and 4% this fall, and closer on big days, but slightly worse at calling 6 inches. Retest on January to March 2027 storms. It needs extra values from Open-Meteo, and the free limit is nearly used up.

Also tested, not built: snow weights tuned on inches or on storms instead of water on all days (question 15; all three lost to today's weights on winter 2024-25), and the gust mix in the lift hold chances (tested in the lift hold thread).

**Highs and lows by kind of day (questions 16 and 17): near misses.** Adding more to highs, and taking more off lows, when the forecast gap between them is wide (sun, dry air) was closer in all eight checks: 3.5 to 5.5% (highs) and 2.3 to 4.5% (lows) at the 602 stations, but only 1.2 to 2.0% and 0.2 to 2.0% at the snow stations. The rule asked for 2% everywhere, so neither is built. Retest both on January to March 2027.

## December 28, 2026, daytime: February to April 2024 as a new test

These three months were never used before. The forecasts come from Open-Meteo's archive, and NBM from NOAA's.

- **Last night's highs and lows hold there too:** highs 30% (SNOTEL) and 22% (others) closer than an equal average, lows 15% and 14%.
- **Built (PR 50):** western highs follow the size of the daily swing on days 1 to 5. 4.3% and 4.2% closer, about 0.1 F.
- **Not built, fluffiness from the air higher up:** big days 3.3% and squared miss 3.1% closer, average miss no better (-0.4%, -1.9 to +1.0).
- **Not built, NBM's own inches:** squared miss 5.7% lower in 2025-26 and 1.4% this fall, but 1.5% higher in February to April 2024.
- **Not built, lows by daily swing:** 2% closer in 2024, nothing this fall after day 1.

## December 28, 2026, later: snow

- **Built: snow near freezing in the Northeast, Mid-Atlantic and Midwest (question 25).** None counts above 2 C, and it is less fluffy from -3 C up (9 inches per inch of water at 0 C, floor 5). On November 2023 to January 2024, never used before, the average miss was 13.2% smaller (9.8 to 16.2), big days 10.6% smaller and the total 10% high instead of 26%. Over all four check stretches 10.4% smaller. A first version that also changed cold snow was dropped, because cold days got worse (question 24).
- **Not built:** averaging in yesterday's forecast (worse everywhere), leaning further the way the forecast moves (did not hold), and ensemble averages on days 4 to 7 (worse everywhere, because their grid is coarse).
- **Built: the same rule in eastern Canada (question 26).** 8.8% closer over three winters at 57 stations, 5.3% on days of 4 in or more. Not in British Columbia (skill at 4 in did not improve), Alberta or Alaska (too few stations, and big days got worse).
