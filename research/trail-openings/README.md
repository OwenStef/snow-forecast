# Which trails open after a storm?

December 28, 2026. Caleb's idea: run the snow pit model at ski areas, on a skied base, to see trail closures and openings coming. Rules and what was changed between rounds are in [PROTOCOL.md](PROTOCOL.md). **Nothing is on the site yet.**

## The short answer

- **Skied snow needs its own setup.** Traffic, bombs and groomers break up old weak layers, so on ground that is already open the new storm snow is what counts. Each storm was run in SNOWPACK on a hard, bonded base in place of the season's pit.
- **It is sound but adds little.** One number from it (the new snow's strength against the weight on it) did as well, with wind, as four snow totals did with wind. Added to snow and wind it lowered the average miss by 1.6%, better in 92% of resampled weeks. The Snowpack tab's normal pit added nothing.
- **Snow and wind together do tell which upper lifts and bowls stay shut at Whistler,** and did so again on a fresh winter. At Palisades, wind alone does nearly as well.
- **At the other areas there is no number yet.** One winter of trail records holds only 20 storms over 40 inches, and nothing beat each area's usual rate.

## How long steep trails stay shut

Black and double black trails that were open just before the storm, at every western area with records, November 2025 to December 2026. Day 0 is the morning the storm starts.

| Snow in the first 4 days | Storms | Day 0 | 1 | 2 | 3 | 4 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|
| 6 to 12 in | 98 | 4% | 7% | 5% | 4% | 5% | 3% | 5% |
| 12 to 24 in | 51 | 8% | 11% | 10% | 9% | 6% | 4% | 7% |
| 24 to 40 in | 24 | 12% | 16% | 16% | 8% | 9% | 8% | 6% |
| Over 40 in | 20 | 6% | 21% | 31% | 32% | 19% | 11% | 15% |

Snow is the model's own, not the ski area's report. A trail counts as open if the last check of the day showed it open, so a late opening is not seen. More in [results/look.txt](results/look.txt).

## What was tested

| Round | Records | Outcome |
|---|---|---|
| [1](results/round1.txt) | Trails, winter 2025-26, 13 areas | **Failed.** Thin cover and storm closures were mixed together. Both snowpacks made it worse |
| [2](results/round2.txt) | The same, storm by storm, 131 storms at 22 areas | **Not shown.** Best rival better than the usual rate in 87% of resampled weeks; 90 was needed |
| [3](results/round3.txt) | With 7 older winters of lifts and bowls at Palisades and Whistler, 224 storms | Snow and wind beat the usual rate in 100%. The skied base helps a little (92%). With the shared weights the 22 areas still gain nothing |
| [4](results/round4.txt) | Those weights on the winter since November 2025, and on forecasts a day old | **Whistler passes:** snow with wind better than wind alone in 100%, area under the curve 0.72 on the fresh winter and 0.70 a day ahead (wind alone 0.68 and 0.63). **Palisades fails:** 0.74 against 0.75 for wind alone |

An area under the curve of 0.5 is a coin toss and 1 is perfect. The fresh winter is small (Whistler 15 storms, plausible range 0.52 to 0.79; Palisades 7 storms, 0.61 to 0.86).

## Limits

- Several versions were tried on the same storms, so the 92% for the skied base is generous. December 2026 was looked at in rounds 1 to 3, and the skied base did no better there.
- The skied base is the same everywhere: 100 cm at 450 kg/m³. No pits dug inside ski areas were found to check it.
- The archive takes some areas' files before noon and some late in the evening. Areas whose files never follow storms were left out, by name in the results.
- **An opening is patrol's decision.** This is for planning a day. It never says a slope is safe.

## What to do next

1. **Run rounds 2 and 4 again after March 2027.** The archive adds storms every week. The weights are reproducible from the scripts.
2. **First openings.** In Colorado, steep trails first opened at a greater modeled depth than easier ones: Breckenridge 71 against 50 cm, Vail 88 against 75, Crested Butte 100 against 65. One winter, looked at and not tested. This is the ground where the full, unskied pit belongs.
3. **Time of day.** The archive's older versions may hold several checks a day, which would show when in the day a trail opened. Not tried.

## Files

`scripts/` runs in this order: `weather.mjs` and `old-weather.mjs`, `pits.mjs`, `table.py` and `lifts.py`, then `score.py` (round 2), `score3.py`, `ahead.mjs`, `round4.py` and `look.py`. Round 1 has its own `table-round1.py` and `score-round1.py`. Each says how to call it. The trail table is made by `load.py`, run inside a clone of the archive.

Records, not copied here because they state no license: [ski-run-scraper](https://github.com/jacobschulman/ski-run-scraper), [tahoe-lift-rulebook](https://github.com/evmonaha880/tahoe-lift-rulebook), [wb_lift_openings](https://github.com/wjmatthews/wb_lift_openings). Weather: Open-Meteo (CC BY 4.0), SNOTEL, PRISM Group, Oregon State University. Arithmetic after Conway and Wilbour (1999), with constants [as given here](https://par.nsf.gov/servlets/purl/10444840).
