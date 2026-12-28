# Chance of a wind hold

December 28, 2026. Rules set beforehand: `PROTOCOL-CHANCE.md`.

**Palisades Tahoe can have an honest percentage, for the whole mountain and for 17 single lifts.** The other ski areas don't have enough lift records yet.

## Palisades Tahoe, 2 or more lifts held
413 days in three winters (117 hold days), each scored with its own week left out of the tuning. The last 20 days are December 2026, forecast the day before.

| Chance given | Days | Lifts were held |
|---|---|---|
| Under 10% | 157 | 1 (1%) |
| 10 to 30% | 118 | 18 (15%) |
| 30 to 50% | 42 | 21 (50%) |
| 50 to 70% | 47 | 35 (74%) |
| Over 70% | 49 | 42 (86%) |

Between 30 and 70% it runs a little low. Average squared miss (lower is better): 0.104, against 0.115 for the warning and 0.205 for always giving the usual rate. It beat the warning in 94% of resampled weeks.

## Single lifts at Palisades Tahoe
17 of 23 lifts with 15 or more hold days passed. Over 4,105 lift-days, chances averaging 1, 7, 15, 24, 39, 62 and 75% came true 1, 6, 16, 27, 36, 59 and 71% of the time.
- Did not pass: Tram, KT-22 (under 15 hold days), Base to Base Gondola, Headwall, Granite Chief, Mountain Meadow, Bailey's Beach. The Tram, Granite Chief, Mountain Meadow and Bailey's Beach did well over three winters but missed on the December check, which had one hold day for each.
- Alpine Bowl, Emigrant, Lakeview, Solitude and Yellow ran too few days this December to be checked there.

## Which wind works best
| Wind used | Miss, all ski areas (x1000) | Five ski areas with a warning |
|---|---|---|
| Average gust through the day, our models (chosen) | 72 | 100 |
| Strongest gust, our models (today's warning uses this) | 74 | 103 |
| Best single model | 75 | 107 |
| Weather Service gust | 79 | 119 |
| Weather Service speed | 81 | 125 |
| Wind near 10,000 ft | 80 | 117 |
Adding direction, wind speed, model spread, the Weather Service or 10,000 ft wind to the chosen one gave no clear gain. A tree method on everything matched it. At Palisades our forecast did as well as the measured crest gust (0.102 against 0.115, 178 days).

## Other ski areas
| Ski area | Hold days / days | Result |
|---|---|---|
| Mammoth | 34 / 182 | About as good as the warning (better in 74% of resamples; 90% needed) |
| Heavenly | 21 / 142 | Warning did better |
| Kirkwood | 30 / 124 | Warning did better |
| Deer Valley | 12 / 132 | Too few hold days |
| Jackson Hole, Big Sky, Park City | 17, 21, 28 | Beat the usual rate last winter, but not this December |
| Snowbird | 24 / 142 | No better than the usual rate |
| Breckenridge, Crystal, Keystone, Northstar, Steamboat, Stevens Pass, June, Copper, Beaver Creek, Crested Butte, Aspen Mountain, Aspen Highlands, Solitude, Vail | under 15 | Too few hold days |
| Winter Park, Mt. Bachelor, Timberline, Mt. Hood Meadows, Telluride | a few weeks of records | Too few |
Every other ski area on the site has no usable lift hold record that we found.

The warning's cutoffs were chosen on the same winter it is scored on, which helps it. No single lift outside Palisades passed.

## Further ahead
At 1 to 5 days, this December, the five ski areas' miss stayed between 0.097 and 0.105. The warning went from 0.096 to 0.117. The chance is pulled toward the middle by the forecast's own error at each distance.

## Limits
- Palisades records before last winter come from its operations posts, read by a program. Where they overlap with the lift status record they missed 11 of 22 hold days, so real holds may be more common than the chance says.
- Winters before December 2026 use each model's first hours, not a true day-ahead forecast. In fall 2026 the day-ahead number was within about 1.2 mph of that, so the effect is small.
- About 25 kinds of wind were compared, so the small lead of the chosen one may be partly luck.

Records: jacobschulman/ski-run-scraper and evmonaha880/tahoe-lift-rulebook (no licence stated; used for testing only, nothing copied to the site).
