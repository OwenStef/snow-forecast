# First accuracy tests, December 25 to 27, 2026

These came before the folders beside this file. Later tests replace some of them, as marked. Scripts are in [early-tests/](early-tests/).

Forecasts were real runs from September 22 to December 24, 2026, scored on weeks left out of the tuning. That is one early season.

| Question | Result | Now |
|---|---|---|
| Is an average better than the best single model? | Yes, 1 to 5 days ahead in the West | Used |
| Should better models count more in the West? | Yes. The miss in water fell 3.3% on day 1, 2.2% on day 2, 1.7 to 1.8% on days 3 and 4 | Used, and held on two more winters (`forecast-backtest/`) |
| Is Alaska too wet? | Yes. Cutting to 70% shrank the miss by 16 to 20% on days 1 to 3 and 7 to 13% on days 4 to 8, but days over 1 inch of water got 2 to 13% worse | Used, and held on two more winters |
| A new rain or snow temperature, 700 hPa temperature, wind, the models' own snow, NBM's snowfall | None reliably beat the rule | Not used. Later tests: `wet-bulb-test/`, `terrain-wind/` |
| Raise totals to match big storms at SNOTEL | Water got better, but measured inches got 9 to 23% worse | Not used |
| Correct a storm with what nearby stations have measured so far | No gain over the next 6 to 48 hours. A place's own gauge gave 3% at best | Not used |
| New weights or scaling for Japan, Austria and Switzerland | Nothing reliable. Days over 20 cm came out at 30 to 70% of what was measured. Most stations sit far below the ski areas, and Switzerland had 7 days of data | Not used |
| The same for France, 83 stations above 1,000 m | Totals about 20% high on days 1 to 3 and 38% on day 4. Scaling down made big days 40 to 65% worse | Not used |
| Add France's fine-scale model, AROME | Day 1 miss 3% smaller in France, none in the Pyrenees | Retest in spring |
| Catalan Pyrenees, 15 stations | We forecast about twice the measured depth, but our water was close to the gauges (theirs came to 0.91 of ours). The sensors probably lose snow to wind and settling | Don't cut the forecast on this |

Not checked: Italy, Norway and Sweden (later in `forecast-backtest/`), Hatcher Pass and Thompson Pass.

## Traps

- A SNOTEL daily value is the reading at the **end** of its date. One day off makes every model look useless.
- Open-Meteo's joined files hold only each run's first hours. They show how a model leans, not how it does days ahead.
- The `data_run/` files are kept for about 3 months. `collect.sh` saves them.
- Every other row in raw NBM files runs backwards.
- ECMWF's AI model starts in February 2025.

## Full-season rerun, May 2027

The project owner's Claude saves forecasts in February and April and reruns this in early May. The saved forecasts are too big for the repo. Questions: do the weights still beat an equal average after December 24, would new ones beat them, and do storm scaling, AROME and the Alaska cut hold up?

## Run it

The scripts read data they download and have paths from the machine they ran on. Copy the folder outside the repo and `pip install -r requirements.txt`. `sel.py`, `pts.py` and `grid.py` make the station and grid lists.

1. `bash collect.sh START END FOLDER` saves the runs, and `export START=... END=...` sets the days.
2. `get_obs.py`, `obs.py`, `air2.py`, `prep.py` line up the measurements.
3. `score.py` is the West, `mcs.py` each region, `wt.py` the weights, `airscore.py` sky and wind, `ext.py` big storms and 3-day totals.

`upgrade-tests/README.md` covers the rest. Check: with `END=2026-12-24`, `score.py` gave 0.50 for the average and 0.59 for ECMWF on day 1.
