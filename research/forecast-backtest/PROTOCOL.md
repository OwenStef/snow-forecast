# Backtest of every region: rules fixed before any score was computed

Written December 27, 2026. Rule or weight changes are judged against the forecast that is live today.

## What counts as already tested ("leave it")
A part of the forecast counts as soundly tested only if all of these hold on data it was not tuned on:
at least one full winter (November to April), at least 15 stations, at least 20 separate storm days
(0.5 in of water or more at 3 or more stations), and storms and bias were looked at as well as the average miss.
The western weights do not meet this yet: they were tuned and checked inside one autumn (September 23 to December 24, 2026).

## Data
- A. Forecasts as issued, all 11 models, 00Z runs, September 25 to December 26, 2026, days 1 to 7 ahead.
  A missing 00Z run is replaced by the 18Z or 12Z run before it.
- B. Joined first hours of every run, winters 2024-25 and 2025-26 (November 1 to April 30). It says which models are good in a
  full winter, but not how that changes 2 to 4 days ahead.
- Measured: SNOTEL (West, Alaska); NOAA daily records (US outside the West, Canada, Norway, Sweden, Spain, Japan, Germany's Alps,
  Austria, Switzerland); hourly records (Swiss, Austrian, Japanese stations) for this autumn.
- Each station's own height is used, with the site's snow rule. A station's reading hour is taken from its record, or, where the
  record does not say, from the 6-hour shift that best matches the equal average.

## Splits
- West: today's weights were tuned on the autumn, so the two winters in B are the untouched check. New western weights
  are fitted on winter 2024-25 plus autumn before November 23, and checked on winter 2025-26 plus November 23 on.
- Everywhere else: fit on winter 2024-25 plus autumn before November 23. Final check, scored once:
  winter 2025-26, and as-issued forecasts for November 23 to December 26.

## Candidates (few, so that luck does not pick the winner)
1. Equal average. 2. Today's western weights. 3. Weights fitted per area, pulled toward equal. 4. Equal average without the
two worst models of the tuning data. 5. A single scale factor on the better of those. One is chosen per area on tuning data only.

## Pass: all of these, on the final check
1. Average miss in water is lower than today's by 1% or more on days 1 to 4 together, and not higher on any one of those days.
2. The gain is unlikely to be luck: 90% range from resampling whole days stays below zero.
3. Winter 2025-26 (B) also improves, in at least 4 of 6 months.
4. Days with 0.5 in or more of water (measured or forecast): miss not higher.
5. Total water no further from measured than today's (within 1 point).
6. Where new snow is measured, the miss in inches is not higher.
An area with fewer than 15 stations or 20 storm days in the final check "can't tell", and stays as it is.

## Also tested, no change planned
Western weights against the equal average on days 5 to 7; the Alaska cut to 70%; storm start and stop times against hourly gauges;
storm odds against what fell, if the ensemble runs can be read.

## Added after tuning, before the final check was opened
- A candidate must also not worsen storm days, or move the total more than 1 point further from measured, on the tuning data.
- No scale factor for Scandinavia: only rain gauges there, which miss blowing snow, so scaling down to them would be wrong.
  British Columbia keeps its scale, because ruler-measured new snow also came out about 38% too high there.
- Chosen (day 1 / days 2 to 4): Alaska western / none (all with the live 70% cut). BC fitted x 0.85 / same.
  Alberta fitted / fitted. Eastern Canada western / western. Northeast none / western. Midwest western / none.
  Mid-Atlantic western / without the two worst. Japan western / western. Alps none / none. Spain fitted / fitted.
  Scandinavia fitted / fitted. West: a new fit gained under 0.2 points on tuning data, so no new weights; its one
  candidate is using the days 2 to 4 weights on day 5 as well.
