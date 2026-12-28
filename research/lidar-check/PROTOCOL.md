# Checking the snowpack model's depth against airborne lidar (written Dec 28, 2026, before any lidar was opened)

**Lidar.** Boise State CryoGARS / NASA, Mores Creek Summit, Idaho. SNEX_MCS_Lidar (17 flights, Feb 2022 to May 2025) and NIVAL_MCS_Lidar (12 flights, Dec 2025 to Apr 2026), from NSIDC. Free to use with citation. Winter 2026-27 flights sit on Boise State's server with no stated terms and are NOT used.
**Model.** The site's own code (public/pit, main at 940711f): ECMWF hourly weather, SNOTEL, PRISM, SNOWPACK. Run once for each winter at the middle of the area, for heights of 1600, 1900, 2200 and 2500 m, slopes of 15 and 35 degrees on 8 aspects, and flat ground, then read off between them. The site's stretch for thin snow is applied.
**A warning on fairness.** The Mores Creek Summit SNOTEL station is inside the area, so total snowfall is as well known here as anywhere. The size of the miss says little about places far from a station. The pattern by aspect, height and steepness is what this can teach.

**Units.** 50 m squares. Lidar depth = mean of the depth pixels in the square, kept when at least 80% are valid. Height, steepness (plane over 20 m, averaged) and aspect (plane over 50 m) from the lidar's snow-free ground. Main set: open ground, less than 10% of the square with plants over 2 m. Forest is reported apart. Squares next to each other are not independent, so ranges come from resampling 1 km blocks and flights together.

**Scores.** (1) Bias and typical miss, in cm and percent, by flight. (2) The same by aspect (8), height (150 m) and steepness (0-10, 10-20, 20-30, 30-40, 40+). (3) Pattern only: each flight's mean miss removed from model and from lidar, so weather errors drop out. Compared with: the same model on flat ground at the square's height; one depth for the whole area; and the depth on the SNOTEL sensor.

**Tuning and testing are kept apart.** Tuning: winters 2021-22 to 2023-24 (13 flights), half of the 1 km blocks, taken in a checkerboard. Test: winters 2024-25 and 2025-26 (16 flights), the other blocks. Opened for scoring once, with everything fixed. The uncorrected model's scores are reported on both.
**Corrections tried** on tuning data, whole winters and blocks left out in turn: sun side (cosine and sine of aspect times steepness), height, steepness, shelter from the winter's west wind and hollow or ridge at 100 and 300 m. Each as a multiplier of modeled depth.
**Adoption.** One area cannot show that a correction holds elsewhere. It goes to the model's own thread as a candidate only if it wins the locked test AND lowers the depth miss at real pits elsewhere.

**Steepness.** On the same squares and at single points: slope over 20 m from Mapterhorn zoom 13 and 14 against slope from the lidar ground over 5, 10 and 20 m, and the share of 30+ degree ground that the map shows as 30+. No tuning, so all of the area is used.

Changed before any lidar was opened: height steps of 300 m instead of 150 m and two steepnesses instead of three, to save run time. On winter 2021-22 at 35 degrees, reading 1750 m off between 1600 and 1900 m was within 3 cm on the four days checked through March, and within 8 cm in April.

## Other mountains (added Dec 28, before any score of any kind)
Eleven place-winters: NASA Airborne Snow Observatory 50 m depths (ASO_50M_SD: San Joaquin 2017-18 and 2018-19, Tuolumne 2017-18, Kaweah/Kings 2018-19, Merced 2018-19, Crested Butte 2017-18, Maroon/Castle Creek 2018-19, Blue River 2018-19) and SnowEx lidar (SNEX20_QSI_SD_3m, March 2021: Cameron Pass, Little Cottonwood, Banner Summit). Grand Mesa area and Fraser were left out because they have almost no steep open ground. One 8 km box each, the one with the most measured ground. Flights from December to May 3. Ground from Mapterhorn, trees from ESA WorldCover, open = under 10% trees. The model runs at the 2nd and 98th percentile of height, 35 degrees and flat.
Use: (a) the aspect and steepness pattern of the miss in each place, (b) whether any correction fixed on the Idaho tuning data lowers the pattern miss there. Nothing is fitted on these places before that check.

## Fixed before the locked test (Dec 28)
From tuning (13 flights, half the blocks). The model as it is: miss 24% (17% on flights averaging over 40 cm), pattern miss 14 to 18%, against 23% for flat ground. Corrections, whole winters and blocks left out together: sun side + height + steepness lowers the pattern miss from 14.2 to 13.1% on flights averaging over 40 cm, and adding shelter and wide ridges gives 12.9%. Shelter from the wind alone made it worse, because the weather model's wind has no steady direction there.
Main candidate: modeled depth x exp(-.19 south + .15 east + .13 height - .07 steepness - .09 over 30 degrees), exact numbers in cand.json, "mod ground". Second candidate: "mod ground+wind". Both are scored once on the locked half of winters 2024-25 and 2025-26, then unchanged on the other mountains.
Also tried on tuning only: sunny slopes at full and three-quarter steepness instead of half.

Changed after a first partial look at four of the other places: height in the correction is counted from the middle of each box and not from 2,000 m, since those boxes sit at 3,000 m and more. The pattern there is depth as a share of its own mean, so a miss in total snowfall drops out. Flights with under 40 cm of snow on average are left out, as in the locked test.
