# New snow pits for the snowpack model

Collected December 28, 2026. All earlier pits came from SnowPilot and ended in August 2025. This adds two other public sources. **The pits themselves are not in this repo**, only the scripts and counts.

## Result

30,318 new pits with a date, a position, a height, a total depth and at least four full layers, from January 2017 to December 2026. Another 9,883 have layers but no total depth.

| | To learn from | Locked for a final score |
|---|---|---|
| Pits | 14,435 | 15,883 |
| With a stability test and its depth | 9,658 | 10,517 |
| With a weak layer marked by the observer | 1,040 | 887 |
| South-facing (120 to 250 degrees), 15 degrees or steeper | 2,690 | 3,034 |
| Alps | 8,074 | 8,237 |
| Norway and Sweden | 3,972 | 6,010 |
| Slovakia, Czechia, Poland, Ukraine | 900 | 941 |
| Pyrenees and Spain | 421 | 178 |
| Svalbard and Greenland | 925 | 63 |
| Elsewhere, mostly the Caucasus | 143 | 454 |

Almost none are in North America, so these cannot replace a fresh test set for the western US.

## Sources and terms

| Source | Terms | How it was read |
|---|---|---|
| [regObs](https://www.regobs.no), Norway | [NLOD](https://varsom.no/en/about/regobs/regobs-terms-of-service/), compatible with CC BY. Credit regObs, Varsom and the observer | Its public API, no sign-in to read |
| [LAWIS](https://lawis.at), Austria and neighbors | Its [guide](https://lawis.at/info/en/lawis_info_en.pdf) calls everything public and free to use. No named license, so ask before showing or sharing pits | The profile export that its own site documents, no sign-in |

Looked at and not used:

- **SnowPilot's own site:** its robots.txt blocks automated readers and says no AI training. Newer pits need an export or a clear yes from SnowPilot.
- **EnviDat, Switzerland:** 742 profiles with stability tests, open terms, but its robots.txt blocks the dataset pages. Worth downloading by hand.
- **NASA SnowEx:** needs an Earthdata sign-in.
- **Météo-France snow stations:** open, but without layers.
- **Center for Snow and Avalanche Studies, Colorado:** PDFs only.

## Cleaning

- Dropped: fewer than four layers, no position or height, before 2017, a layer without depth, thickness or grain type, layers that overlap or leave gaps, and repeats.
- Also dropped: any pit within 1 km of a SnowPilot pit on the same day (28).
- Test depths are measured from the surface. They fall on a layer boundary 75% of the time in LAWIS and 51% in regObs, against 7% and 9% if read as heights above ground.
- regObs fills in total depth from the layers. It is kept only when the observer said the pit reached the ground.
- A regObs aspect of north with no slope is treated as missing, because north is also the form's default.
- Neither source says whether depth is straight down or square to the slope.
- Pit heights were not checked against a map.

## Split

By whole map square, the rule `local-data` already uses: CRC32 of `floor(latitude x 4),floor(longitude x 2)`, last digit 0 to 3 to learn from and 4 to 9 locked. No square is in both. The model has not been run on the locked pits.

## Scripts

Run in order: `1-get-regobs.py`, `2-get-lawis.sh`, `3-convert.py`, `4-check-test-depths.py`, `5-clean-and-split.py`. Paths are from the machine they ran on. The last one also needs the list of SnowPilot pits, which is not in the repo. Observers' names are not kept.
