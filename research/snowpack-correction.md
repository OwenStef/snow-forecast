# Can measured snowpack make the snow forecasts better?

**Tested December 28, 2026. Not a clear win, so the site was not changed.** Worth one retest with the full 2026-27 season,
because both ideas together helped a little on big snow days.

## What was tried

The western forecast as it was on December 28, 2026 (`WEIGHTS.west`, and `snowShare` and `snowRatio` in `engine.mjs`) against the same forecast with:

1. **Area lean.** Water is multiplied by what nearby SNOTEL stations measured divided by what was forecast there, over past winters.
2. **Local fluffiness.** Inches are multiplied by how fluffy new snow is at nearby SNOTEL stations (gain in depth over gain in snow
   water), compared with the site's rule at the same temperature. Only the local pattern is used, not the level: SNOTEL depth gains
   run about 40% low, because snow settles before midnight and pillows measure a whole day.

Nearby stations count less with distance and height difference, and a few inches of "no change" are mixed in so that a thin record
cannot swing the result. A station never helps correct itself, because a ski area is not a station.

## How it was judged

- **Learned on** winters 2024-25 and 2025-26 (October to May), from Open-Meteo's joined archive. That archive keeps only the first
  hours of each model run, so it shows how a model leans but not how it does days ahead. Seven models are in it for both winters.
- **Judged on** fall 2026: real forecasts 1 to 4 days ahead, measured days from September 22 to December 24, all 11 models. None of it was used for tuning.
  Also learned on one winter and judged on the other.
- **Measured by** SNOTEL water (433 stations), and new snow in inches at observers' gauges (up to 775 stations, CoCoRaHS and Weather Service).
- "Miss" is the sum of the daily misses. Minus is better. Brackets are the 95% range when whole weeks are resampled.
- Storm days are 1 inch of water or 6 inches of snow, measured or in either forecast. Picking them by the old forecast alone flatters any change.

## Results

Change in miss, fall 2026, real forecasts:

| | Day 1, all days | Day 1, storm days | Day 2, all days | Day 2, storm days |
|---|---|---|---|---|
| Area lean, water at SNOTEL | -0.1% [-0.7, +0.5] | -1.4% [-3.1, +0.1] | -0.1% [-0.7, +0.4] | -0.8% [-2.5, +1.0] |
| Area lean, inches at gauges | 0.0% [-0.8, +0.8] | -3.4% [-6.3, +0.4] | +0.1% [-0.7, +1.3] | -4.5% [-6.3, -1.5] |
| Fluffiness, inches at gauges | +0.8% [-0.3, +2.4] | +0.6% [-2.3, +4.1] | +0.4% [-0.5, +1.5] | -1.7% [-5.8, +0.7] |
| Both, inches at gauges | +0.9% [-1.1, +3.2] | -2.4% [-7.3, +4.2] | +0.4% [-1.2, +2.4] | -5.9% [-9.1, -1.1] |

Days 3 and 4 gained nothing clear either. The fall had only 24 to 39 storm days with inches at the gauges, so those columns are weak.

One winter judged by the other has far more storms (inches at gauges, both ideas): all days 0.0% and -0.1%, storm days -1.9%
[-4.7, +0.3] and -1.9% [-3.1, 0.0], days with 6 inches or more measured -3.5% and -3.7%. That last group is chosen by what was
measured, so it favors anything that raises totals.

## Why it does not carry over

- A station's own lean is real and steady: winter to winter it matches with r = 0.82, and using it cut that same station's miss by
  2.4% on day 1 this fall, and by 6.8% on storm days.
- Most of it belongs to the spot, such as wind at the gauge, trees, or the side of a ridge. Learned from neighbors, almost all of the gain is gone. At 32
  gauges within 4 miles of a SNOTEL the correction made water 1.8% worse.
- Fluffiness is similar: the SNOTEL pattern does agree with the gauges' (r = 0.52), but its size is small next to the forecast's own misses.
- Learning the lean from this season so far, instead of past winters, also changed all days by less than 1%.

The nearest station is a median of 2.4 miles from a western ski area, so most areas are in the "neighbor" case.

## Not tested

- Ski areas' own snow stakes and snow reports. The site has no free source for them, and they would be the direct test of a ski area's own lean.
- Most gauges with inches sit below ski areas, and there was no test of measured inches at summits.
- How deep the snow on the ground is, as a signal by itself. It says what already fell. Using what had fallen so far in a storm
  was tested on December 27 and did not improve the next 6 to 48 hours.
- Places outside the West.

## Run it again

The scripts and the station list are in `snowpack-correction/`. Copy that folder somewhere outside the repo, `pip install -r requirements.txt`, `mkdir fc wj dl`, then:

| Step | What it does |
|---|---|
| `python3 setup.py` | Stations and grid cells from `stations.csv` |
| `START=2026-09-22 END=2026-12-24 python3 fetch.py precipitation,temperature_2m snow` | Real forecasts, one file per run. Run it twice, to retry dropped connections |
| `START=2026-09-22 END=2026-12-24 python3 get_obs.py; python3 obs.py; python3 tens.py` | This fall's measurements, lined up hour by hour |
| `python3 wj.py; python3 wobs.py; python3 bw.py` | Both past winters: forecasts, measurements, lined up |
| `python3 area1.py; python3 dens1.py` | The two ideas, with the settings picked on the winters |
| `python3 fair1.py; python3 win1.py` | The numbers above |

It takes about 10 minutes and 3 GB, needs no keys and uses none of the site's forecast calls. **Open-Meteo keeps single runs for only about 3
months**, so the September runs are already going. The project owner has a copy of the runs from September 22 to December 24.
For a later season, change the dates in `tens.py`, `wj.py`, `wobs.py` and `bw.py`. A SNOTEL daily value is the reading at the
END of its date; one day off makes every model look useless.

Data: Open-Meteo (CC BY 4.0) and the weather services behind it, USDA NRCS SNOTEL, NOAA GHCN-Daily, CoCoRaHS (CC BY 4.0).
