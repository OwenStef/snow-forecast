# Professional snowpack reports

Published reports by avalanche professionals were used to check the snowpack model and to test simple rules. **The reports are not in this repo,** because they belong to their authors, so `test-dry-spell-rules.py` shows the method but can't run from here.

**The Snowpack page against 28 reports** that give a date, a place and the depth of the layer they worried about: the first pick was at that depth in 13, and one of three picks in 19. A fixed guess of 60% of the depth got 3, and three fixed depths got 15.

**Simple rules on 65 dated layers from one Idaho area,** over 10 winters, each winter scored with rules set on the others:

| Way of guessing the depth | Typical miss | Within 15 cm |
|---|---|---|
| Always the usual depth | 15 cm | 55% |
| Snow since the newest dry spell | 28 cm | 32% |
| Snow since the longest dry spell | 36 cm | 22% |

A dry spell of 4 or more days followed by snow came before 86% of days with a persistent weak layer, but also before 79% of all December to March days, so it says little alone. A night below 5 °F in the past two weeks came before 56% of those days and 37% of all days. That is only a lead: one station, and one of seven clues tried.

The script also needs daily data from SNOTEL station 637 (free from USDA NRCS).
