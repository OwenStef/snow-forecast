# Snowpack model depth against airborne lidar: results (Dec 28, 2026)

Plan: PROTOCOL.md, with every change made along the way. "Miss" is the average distance between modeled and lidar depth on 50 m squares of open ground. "Pattern miss" takes out the average, so only the differences from slope to slope count.

## Mores Creek Summit, Idaho (a SNOTEL station is inside the area)
| | Three earlier winters | Last two winters, kept aside, scored once |
|---|---|---|
| Lidar and model depth | 125 and 127 cm | 87 and 81 cm |
| Miss | 19 cm | 16 cm |
| Miss with flat ground's snow on every slope | 24 cm | 20 cm |
| Pattern miss, model / flat ground / one depth everywhere | 16 / 21 / 29 cm | 13 / 16 / 27 cm |

- Steep (25 degrees and more) south slopes: 15% too deep on the earlier winters, 29% on the last two (216 squares).
- Above 2,100 m: about 7% too shallow, then about 10 to 11%.
- At the station itself, lidar and the depth sensor agree within about 10 cm on the nine flights checked.
- About 70% of what the model still gets wrong at a square comes back in other winters (correlation .70 to .74), so it comes from the place and not from the weather.

## Other mountains: 10 place-winters in CA, CO, UT and ID, nothing fitted there
- The same pattern: southwest slopes too deep in 10 of 10, south in 7 of 10, north and northeast mostly too shallow, ground of 30 degrees and more too deep in 9 of 10. See results-other-mountains.txt.
- The miss is much larger, 24 to 76%, and slopes explain less of the snow. Eight-kilometer boxes run from one weather point, and wind matters more above the trees.

## Corrections (multipliers of modeled depth, fitted on the earlier Idaho winters, numbers in scripts/cand.json)
| | Idaho, last two winters, pattern miss | Other mountains, change in pattern miss |
|---|---|---|
| None | 15.2% | 35.6% (flat ground 37.8%, one depth 39.9%) |
| Sun side, height, steepness | 14.2% (-2.1 to +0.4) | -1.0 points (-2.7 to +0.2), better in 7 of 10 |
| The same, with shelter from wind and wide ridges and hollows | 13.1% (-2.9 to -1.1) | -3.1 points (-4.6 to -2.0), better in 10 of 10 |

The second one passes both lidar checks but fails the third one the plan asks for. At 2,046 real pits (`../pit-model/scripts/round7/lidar.py`), the parts that could be tested made the typical depth miss worse: sun side and steepness 16.4% to 17.2%, height 16.4% to 18.6%. Shelter and ridge or hollow could not be tested there, because pit positions are too coarse. **So it does not go on the site.** People tend to dig where the snow is deep enough, while lidar also sees bare and scoured ground, which may explain the difference (a guess).

## Sunny slopes at their real steepness instead of half
Earlier Idaho winters: miss 17% against 22%. Last two winters: 27% against 28%, a tie, with the sign of the bias turned around. Other mountains: 31.8% against 34.7% of the mean depth, closer in 10 of 10 places, but by under 1 point in 5 of them, and Tuolumne alone gives over half of the gain. So full steepness is never clearly worse for depth and sometimes much better. Half was chosen for layer types on 357 pits, so the pits decide (results-sunny-steepness.txt).

## Terrain map
Mapterhorn at zoom 13, over the same 20 m as the lidar: shows 95% of the ground that is 30 degrees or steeper as 30 or steeper, and 99% of what it shows as that steep is. Reads 40 to 45 degree ground 0.6 degrees too gentle. This area may have been mapped by laser before, so other places can be worse. Measured over 10 m, lidar finds a little more steep ground: 19.7% of the area against 17.1% on the map.

## Data and credit
Mores Creek lidar: SNEX_MCS_Lidar and NIVAL_MCS_Lidar (doi 10.5067/DPFDH2M49DQG), Boise State CryoGARS, NASA NSIDC DAAC. ASO_50M_SD and SNEX20_QSI_SD_3m, NASA NSIDC DAAC. Cite them wherever results are shown. Flights from winter 2026-27 were not used.

## Closed: sunny slopes stay at half steepness (Dec 28)
Full steepness was scored against half at real sunny pits (`../pit-model/PROTOCOL.md`). 368 tuning pits: layer types -0.4 points, depth miss 18.4% against 18.7%. 191 other pits: layer types -1.2 points, depth miss 17.8% against 16.8%. Full steepness lost on layer types both times and depth is close to a tie, so nothing changes.
