# Backtest of every region, December 27, 2026

Rules were fixed first, in `PROTOCOL.md`. "Miss" is the average miss in water per day. Percentages are against the forecast that was live.

## What changed on the site
| Area | Change | Winter 2025-26 | Storms after Nov 22, 2026, as issued |
|---|---|---|---|
| British Columbia, day 1 | Its own weights, NBM and HRRR most | miss -15%, better in 6 of 6 months, storms -13%, new snow in inches -17% | miss -13%, storms -14%, new snow -13% |
| Alaska, day 1 | The western day 1 weights, with the 70% cut kept | miss -3.4%, 6 of 6 months, storms -3.1%, new snow -2% | miss -3.9%, storms -2.5% |

## What was already right, and stays
- **Western weights.** They had been tuned and checked in one autumn. On two winters they had never seen (about 300,000 snow
  station days) they missed by 4.7% and 5.4% less than an equal average, by less in all 12 months, and by 8 to 9% less on storm days.
  Valley gauges agree (5.7% and 5.9%). New weights fitted here gained under 0.2 points, so none were made.
- **Alaska's 70% cut.** It cut the miss by 12 to 17% at snow stations in both winters, storms included.
- **Equal average from day 5 in the West.** Using the days 2 to 4 weights on day 5 gained 0.8% at snow stations: under the 1% rule.

## Where nothing passed, so nothing changed
| Area | Why |
|---|---|
| British Columbia, days 2 to 4 | Passed at BC's own gauges (5 to 8% better), but lost by up to 3% at 53 US snow stations just south of the border. Most BC gauges are in valleys |
| Alaska, days 2 to 4 | Not picked on tuning data, because it moved the total further off. It then did well in the final check (4 to 6% better), so test it again in May |
| Alberta | Can't tell: 2 storm days in the winter and none this autumn. Day 1 as issued was 10% worse |
| Eastern Canada | Better in winter (2.8%), but the autumn gain could be luck |
| Vermont, New Hampshire, Maine, New York | Days 2 to 4: better on average (2.0%), but not on day 4 |
| Midwest, Mid-Atlantic | Small gains that could be luck; Mid-Atlantic day 4 was worse |
| Spain | Better in winter (4.1%), but totals drifted 3 points further off, and no usable gauges for as-issued forecasts |
| Norway and Sweden | Better on average (5.5%), slightly worse on storm days |
| Japan | Can't tell: this autumn's gauge data is unreliable, and last winter's has almost no storms |
| Alps (France, Switzerland, Austria, Italy) | No candidate was better on tuning data. Italy has too few stations for any test of its own |

## Storm times and odds (measured only, nothing changed)
- **Start:** within 3 hours of the first snow report 76% of the time, within 6 hours 90% (244 storms, 46 airports). Typically 1 hour early.
- **Stop:** within 3 hours 54% of the time. No snow was reported near 16% of forecast storms.
- **Odds** (West): clearly better than a yes or no from the average. At mountain snow stations low chances are too low: around 10% on
  day 2, it happened 28 to 36% of the time. At valley gauges that measure new snow in inches they are not. See the next section.

## Correcting the odds: tested, did not pass, not changed
Rules: `PROTOCOL-odds.md`. Output: `results-odds-correction.txt`. The best simple correction lets each run be off by about half its total.
It was fitted on October 1 to November 20, 2026.

| Change in squared error (lower is better) | Mountain snow stations | Valley new-snow gauges |
|---|---|---|
| November 23 to late December 2026 | -2.3% | -4.4% |
| Winter 2025-26, every 4th day | -3.2% | -5.1% |

It lowered the overall error in both checks, but only by pulling high chances down. It did not fix the low ones, which was one of the conditions:

| Chance of 1 in or more, where the site says 5 to 40% | Said | Corrected | Happened |
|---|---|---|---|
| Mountain stations, late autumn | 20% | 19% | 45% |
| Mountain stations, last winter | 19% | 18% | 33% |
| Valley gauges, late autumn | 19% | 19% | 19% |
| Valley gauges, last winter | 18% | 18% | 11% |

Mountain stations and valley gauges pull in opposite directions, so one correction can't fix both. Valley gauges also had only 6 days with 6 in or more
at 3 or more places this autumn, too few by the rules. Mountain stations measure snow water, counted here as 10 in of snow per inch,
and blowing snow can add false gains of 0.1 in, so part of the gap there may not be real. The last-winter check left out the step that
centers the odds on the site's average, because that average doesn't exist for then.

## Big, wet storms: no fix passed, totals not changed
Rules: `PROTOCOL-wet-storms.md`. Output: `results-wet-storms.txt`.

The site does assume snow that is too fluffy in big, wet storms. It stays near 12 in of snow per inch of water. In the West, observers measured
14.8 on light days (0.1 to 0.2 in of water), 10.6 at 1 to 1.5 in and 8.2 above that. In the rest of the US it fell from 15.8 to 5.4.

But in the West the forecasts also have too little water on those days (62 to 76% of what was measured), so the two errors mostly cancel.
Forecast new snow against measured, first hours of each run:

| | Winter 2024-25 | Winter 2025-26 |
|---|---|---|
| West, days with 6 in or more measured | -31% | -26% |
| West, days with 6 in or more forecast | +15% | +13% |
| West, 6 in or more forecast or measured | -15% | -14% |
| West above 6,500 ft, forecast or measured | -27% | -26% |
| Rest of the US, forecast or measured | +13% | +20% |

- **The fix:** three ways of cutting snow in wet storms were fitted on winter 2024-25. All lowered the average miss (2 to 11%), but raised the
  miss on days with 6 in or more by 3 to 16% in the West and 46 to 52% elsewhere. All failed there, so none went on to the final checks.
  Weaker cuts, tried afterwards, also failed. In the West the smallest gained under 1% and made totals lower still. In the rest of the US a light
  cut brought big totals from 13% high to 2% high, but still raised the miss on 6 in days by 4%.
- **Settling:** outside the West, offices that add up readings through the day got nearly the same ratios as once-a-day observers (6.2 for both on
  the wettest days), so settling explains little of it. That rests on few office readings (6 to 88 per group). The West has too few to tell.
- **Outside the West** big totals do run high in both winters. Some of that is expected: the biggest forecasts are often the ones that miss.
- The 2025-26 column was worked out after the decision, only to describe today's totals. Anyone testing a new fix there should know it was seen.
- A real fix would have to correct water and fluffiness together.
- Picking days by what was measured makes any forecast look low, and picking by what was forecast makes it look high. "Forecast or measured" is the fairest row.

## Limits
- The winter data holds only each model's first hours, so it says which models are good, not how they do 2 to 4 days ahead.
- As-issued forecasts exist only from September 25, 2026. The final autumn check is about 5 weeks (4 at the daily gauges).
- British Columbia: only 17 to 22 of its gauges are above 700 m. They gained 7 to 10%. The shipped day 1 weights won at
  nearby US snow stations in winter (6%) and tied in autumn.
- British Columbia's tuned candidate also cut totals by 15%, and passed. It was left out, because valley gauges drive that cut and mountain
  stations nearby already measure more than is forecast. Dropping it was decided after the final check.
- Odds were tested as snow water (0.1, 0.6 and 1.2 in, about 1, 6 and 12 in of snow), with the average's rain or snow split.

## Files
`scripts/` has everything, `final-check.csv` every score, `tuned-weights.json` every fitted set, and the `results-*.txt` files the tables.
