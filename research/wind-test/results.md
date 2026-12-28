# Weather Service gust or our average: which is closer?

December 27, 2026. Nothing on the site was changed.

**Answer: at Tahoe, our average was closer. Across the West the two were nearly tied, and both ran far too low on the windiest days.** So the higher number is not simply the right one, but our lower number misses most days that reach 55 mph.

## Main test: forecast the day before, September 26 to December 26, 2026
Highest gust from 6 AM to 6 PM, mph.

| Stations | Station-days | NWS typical miss | Our typical miss | Closer: NWS / ours |
|---|---|---|---|---|
| Tahoe exposed (Homewood, Tahoe Donner) | 176 | 5.7 | **3.7** | 29% / 63% |
| Palisades Tahoe SNOTEL, 8,010 ft (not in the exposed group) | 92 | 8.4 | **5.1** | 15% / 78% |
| All 13 exposed stations in the West | 1,073 | 6.7 | **6.2** | 40% / 51% |

The Tahoe lead held in a resampling of whole days (1.2 to 2.8 mph). Forecasts made two days ahead gave the same order.

## Second check: December 2025 to March 2026
Our side used only each model's first hours here, an unfair head start.

- Tahoe exposed, 232 station-days: NWS 6.8, ours **4.6**.
- All exposed: NWS 8.0, ours 7.8, a tie.
- Outside Tahoe, on days when either forecast said 45 or more: **NWS was closer**, 11.0 against 13.7, despite our head start.

## Days that reached 55 mph, where the site says "lifts may close"
All 13 exposed stations.

| | Fall 2026: caught of 27 | False alarms | Last winter: caught of 109 | False alarms |
|---|---|---|---|---|
| Our average | 6 | 2 | 20 | 2 |
| NWS | 4 | 5 | 27 | 5 |
| Either one says 55 | 8 | 6 | 33 | 6 |

On those days the forecasts were about 15 mph too low in the fall and 19 too low last winter. The "either" row was worked out after seeing the results, so it is an idea to test, not a finding.

## When NWS says 55 or more and we don't
- **Tahoe** (Homewood and the Palisades SNOTEL, fall): 7 station-days. NWS averaged 62, ours 43, measured 46. Ours was closer on 6 of 7, and 1 reached 55. Last winter had none at the two exposed stations.
- **Outside Tahoe:** 21 station-days across both periods. Measured 55 or more on 15 of them, so there the NWS warning was usually right.

## A correction to the feature ideas list
Its "78 against 41 at Palisades on December 29" compares an evening NWS gust with our daytime one. The site's hours start at 6 AM, not midnight, so that count ran six hours late. For 6 AM to 6 PM the site's NWS figure is **67 against 41**. Counted correctly, the large gaps are 10 of 48 at Tahoe (not 17), 2 of 27 in the rest of California (not 4), and 1 of 264 elsewhere (not 2).

## What this could not test
- **Real ridge tops at Tahoe.** No station there that we may use reports ridge gusts. The two exposed ones are at about 7,100 and 7,400 ft. The biggest NWS numbers, such as 82 at Heavenly tomorrow, are for higher ground, so they remain unchecked.
- **Lift closures.** This compares wind only.
- **Many big Tahoe days.** Only 1 fall day at the two exposed stations reached 55.
- Four Colorado stations report spot readings about every 20 minutes, not the highest gust of the hour, so they read low. Leaving them out did not change the order.
- "Exposed" was judged from terrain. It cannot see trees.

## How it was done
- Forecasts at each station's own point: NOAA's archived NDFD gust grid, issued about 1 PM Pacific the day before, against Open-Meteo's archived 12 UTC runs averaged the way `engine.mjs` does it, for all nine models that give gusts. That archive appears to keep about three months.
- The method matched today's live site: tomorrow's NWS within 0.6 mph on average, our average within 1.5, over 113 ski areas.
- Stations: RAWS, state road and mountain airport-type stations through Iowa State, and SNOTEL. No Synoptic, MesoWest or CDEC.
- Rules were fixed first, in `PROTOCOL.md`. Two changes after a first look: Canada's GEM was added once its archive was found, and a one-step time error in China's CMA was fixed. The conclusion was the same before and after.
- Full output: `results-fall.txt`, `results-winter.txt`. Every station-day was in `table_fall.csv` and `table_winter.csv`, left out here for size. Code: `scripts/`.
