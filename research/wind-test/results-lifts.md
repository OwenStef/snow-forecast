# Can we forecast lift wind holds?

December 27, 2026. Nothing on the site was changed.

**Yes, at five resorts, with a much lower cutoff than today's 55 mph.** Our average gust ranked hold days best at most of them. Wind direction did not improve the forecast for a whole resort, but it seems to matter for some single lifts.

A "hold day" means 2 or more lifts were held. Each cutoff was chosen on last winter.

| Resort | Cutoff, our gust | Last winter: caught | False alarms | December 8 to 27, 2026: caught | False alarms | 55 mph rule, both periods |
|---|---|---|---|---|---|---|
| Palisades Tahoe | 29 mph | 20 of 28 | 13 | 4 of 4 | 0 | 0 of 32 |
| Mammoth | 34 | 18 of 30 | 9 | 2 of 4 | 2 | 1 of 34 |
| Heavenly* | 36 | 12 of 16 | 7 | 4 of 5 | 0 | 3 of 21 |
| Kirkwood* | 31 | 16 of 25 | 11 | 3 of 5 | 2 | 0 of 30 |
| Deer Valley | 28 | 5 of 9 | 5 | 2 of 3 | 1 | 0 of 12 |
| **All five** | | **71 of 108** | 45 of 534 other days | **15 of 21** | 5 of 79 other days | **4 of 129** |

*These two only say "on hold", not why. Some may be snow, ice, avalanche work or a breakdown.

- **Last winter's numbers** were scored with each storm week left out of its own cutoff. They use forecasts from each model's first hours, so they flatter it a little.
- **December's** use real forecasts made the day before, on days the cutoffs never saw. This is the fairer test, but it is only 20 days.
- **As a chance:** at Palisades, Mammoth, Heavenly and Kirkwood, when our gust was 30 or more, 2 or more lifts were held on 57% of days (86 of 151). Below 30 it was 7% (31 of 459).

These gust numbers are not the wind at the lift. Our average runs well below ridge wind, so 30 on our scale can mean far more at the top.

## Weather Service, and wind near 10,000 ft
- The Weather Service gust ranked hold days less well than ours at all five resorts. At Palisades it caught 18 of 28 last winter with 39 false alarms, against our 20 with 13.
- Wind near 10,000 ft was about as good as ours at Palisades, Heavenly and Kirkwood, and worse at Mammoth and Deer Valley. Adding it to ours did not help.

## Wind direction
- **Whole resort:** adding direction made no clear improvement at Palisades, Mammoth, Heavenly, Kirkwood, Jackson Hole or Big Sky. Deer Valley was mixed.
- **Crystal is the exception.** Speed alone was no use there. With the Weather Service's direction the ranking rose from 0.49 (a coin toss) to 0.83, but on only 6 hold days.
- **Single lifts at Palisades,** when our gust was 20 to 40 mph:

| Lift | Held with northeast to southeast wind | Held with other directions |
|---|---|---|
| Siberia Express | 4 of 14 days | 2 of 57 |
| Emigrant | 4 of 8 | 4 of 22 |
| Funitel | 0 of 14 | 1 of 57 |
| Big Blue Express | 0 of 13 | 2 of 54 |
| Bailey's Beach | 0 of 13 | 6 of 54 |

At Mammoth, most lifts were held only with south to northwest wind. Panorama Upper was held with both. These are a handful of days and many lifts were compared, so treat them as clues for more data, not rules.

## Where it did not work
- **Crystal, Big Sky, Park City, Snowbird, Northstar, Breckenridge:** too many false alarms or misses. Most of these don't say why a lift is on hold.
- **Jackson Hole** looked usable last winter (8 of 17, 4 false alarms) but had no holds this December and 4 false alarms.
- **Keystone** ranked well, but on only 9 hold days.
- **Too few holds or records to judge:** June, Copper, Beaver Creek, Crested Butte, Solitude, Stevens Pass, Vail and Aspen. Other ski areas on our site have no records here.

## This week, to check afterwards
Our gust as of midday December 27:

| | Dec 28 | Dec 29 | Dec 30 | Cutoff |
|---|---|---|---|---|
| Palisades Tahoe | 43 | 43 | 56 | 29 |
| Heavenly | 50 | 44 | 59 | 36 |
| Kirkwood | 49 | 44 | 62 | 31 |
| Mammoth | 37 | 35 | 56 | 34 |
| Deer Valley | 17 | 20 | 26 | 28 |

So holds are likely on all three days at the first four, and unlikely at Deer Valley.

## Limits
- The records show what each resort posted, not why. A lift shut all day may only say "Closed", so real wind closures are undercounted.
- One winter plus 20 days.
- The closure records come from a public archive, [ski-run-scraper](https://github.com/jacobschulman/ski-run-scraper), which reads the resorts' own status pages. It was used only for this test. A warning on our site would use our own forecast and the cutoffs, with no resort data.

Rules set beforehand: `PROTOCOL-LIFTS.md`. The lift by lift and extra direction checks came after the first results. Full output: `lifts/`. Code: `scripts/`.
