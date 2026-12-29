# Local data for the snow pit model: what works where (Dec 28, 2026)

## Scores against snow measured by hand (winter 2021-22, settings chosen on 2020-21)
Snow water, January 20 to March 8. "Within a third" is the share of surveys where the estimate was within a third of the measured amount.

| Lower 48, 665 surveys | Typical miss | Within a third |
|---|---|---|
| PRISM precipitation map (new) | 18% | 78% |
| Weather model alone | 26% | 65% |
| Nearest SNOTEL stations, as the page does now | 30% | 56% |

| Nearest station still in use (lower 48, precipitation only) | Stations | PRISM with stations blended in |
|---|---|---|
| any distance | 28% | 19% |
| 10 km or more | 31% | 19% |
| 25 km or more | 33% | 20% |
| 50 km or more | 35% | 19% |
| 100 km or more | 39% | 20% |
| 200 km or more | 47% | 19% |

PRISM itself uses SNOTEL and many other gauges, so hiding a station here does not take it out of PRISM.

Weather model alone elsewhere: Alaska and western Canada 24% (229 surveys), BC's own surveys 27% (208), Switzerland 15% in 2020-21 and 25% in 2021-22 (new-snow water December to February, partly estimated from new snow depth at 1 mm per cm).

BC's own stations looked better within 10 km in 2020-21 (17% against 26%) but not in 2021-22 (34% against 27%), so they are not used.

## One station against the weather model (SNOTEL, winter 2020-21)
Season's water: a station within 10 km misses by 15 to 21%, 10 to 25 km by 21 to 25%, 25 to 50 km by 27 to 29%; the weather model by 26%. Timing over 3 days: the weather model matches at 0.87, a station 10 to 25 km away at about 0.85, one 50 to 100 km away at 0.74. Daily temperature: height matters more than distance (1.2 C near and level, 2.4 C when over 400 m apart, 1.9 C for the weather model).

## Sources checked
"Direct" means a web page may read it, tested with the site's address.

| Source | Covers | Direct | Terms | Use |
|---|---|---|---|---|
| PRISM through ACIS | Lower 48, 4 km, daily, about 2 days behind | yes | free to share with credit, name, address and date | In `local.mjs` |
| SPARTACUS, GeoSphere | Austria, 1 km, daily | yes | CC BY 4.0 | In `local.mjs`, not scored |
| SNOWGRID, GeoSphere | Austria, 1 km, snow depth and water | yes, slow at times | CC BY 4.0 | Possible check on depth |
| California sensors in the SNOTEL service | 64 reporting, snow water only | yes | US government | Not needed with PRISM |
| ACIS stations | US, incl. 140 snow depth stations in part of northern New England | yes | not found | Depth, not built |
| Environment Canada daily climate | Mostly valleys; near Revelstoke only 3 stations report this winter | yes | not checked | Too sparse |
| BC snow stations | about 100 | no, would go through our refresh | Open Government Licence BC | Tested, no gain |
| SLF Switzerland | IMIS and manual stations | no | CC BY 4.0, name and link SLF | Depth, not built |
| seNorge, NVE | Norway, 1 km, daily | no | not confirmed | Would need a server |
| SMHI Sweden, FMI Finland | snow depth stations | yes | not checked | Depth, not built |
| JMA Japan | hourly stations, some with depth; mostly low ground | yes | not confirmed | Depth, not built |

## Cautions
- The current winter's PRISM is preliminary. The scores used finished maps.
- Oregon and Washington gain least: typical misses were 26 to 28% in both winters.
- Hand surveys are at sheltered sites, so wind-scoured or loaded slopes are not covered by these numbers.
- These numbers are for the amount of snow water, not for layers.

## PRISM this winter, and its terms (added Dec 28)
- **Terms:** data may be "freely reproduced and distributed". Any use must show "PRISM Group, Oregon State University, https://prism.oregonstate.edu" and the date it was read. I found no separate terms for ACIS, the service that delivers it.
- **Preliminary maps:** water from October 1 to December 25, 2026, at 226 SNOTEL gauges: typical miss 6%, against 17% for the weather model alone. Finished maps for the same stretch of 2021 missed by 5% at 216 gauges. Day by day the preliminary maps match less well (0.91 against 0.98).
- **Limit of that check:** PRISM draws on SNOTEL, and no station could be kept out of it. No December hand surveys were filed yet. Those will be the first independent check of this winter.

## Snow depth stations: tested, not used
Each station hidden in turn, depth on January 1, February 1 and March 1, corrected by how far the model was off at the 6 nearest others.

| Region | Model alone, 2020-21 | Corrected | Model alone, 2021-22 | Corrected |
|---|---|---|---|---|
| Switzerland, 103 stations | 20% | 21% | 31% | 28% |
| Japan, 148 | 39% | 33% | 28% | 28% |
| Northeast with PRISM, 260 | 20% | 18% | 20% | 20% |

No difference was clear of chance. A first run looked better, but it used one snow density all winter, and the correction was mostly fixing that. SNOWPACK works out density itself, so a gain there is unlikely. Austrian, French and Italian stations were not tested.

# Overnight, December 28

## Snow water at hand surveys, winters nothing was chosen on (typical miss, average miss capped at 100%)
| | Lower 48, 2023-24 | Lower 48, 2024-25 | British Columbia, 2025-26 |
|---|---|---|---|
| Surveys | 570 | 609 | 208 |
| ECMWF, snow by temperature | 26%, 30% | 27%, 31% | 35%, 41% |
| PRISM, snow by temperature | 19%, 26% | 21%, 29% | |
| PRISM, new rain and snow rule | 17%, 22% | 18%, 25% | |
| The same with 30% of NOAA's map | | 17%, 23% | |
| Four weather models, new rule | | | 21%, 27% |

NOAA's map takes in SNOTEL and may take in some surveys. Its gain over PRISM is clear in the average miss only.

## Left out
- Averaging weather models outside Canada: worse at 102 Swiss stations, not better in both tests in Alaska. Swedish stations were only checked with the full model, not with other weather models.
- The rain and snow rule made no clear difference to full-model depth at 105 stations in Alaska, Sweden and Switzerland.
- Correcting snow in Alaska with snow stations helps within about 30 km (73% miss down to 18 to 33% in the simple model), which the page already does to 25 km. Pits near stations around Juneau and Haines still came out twice too deep in the model.

## One Idaho station, Mores Creek Summit, December 25
125 mm of snow water with PRISM and the new rule, 145 mm at the station there. NOAA's map had 134 mm on December 28.

## The pit outside the western US (641 pits kept aside, scored once, snow pit branch at 6f0ffb2)
See results-pits-elsewhere-final.txt. Depth from a pit is a hard test, because wind decides how deep one spot is.
- Western Canada: layer types match 60% in the BC interior and 67% in the Rockies. The first weak layer pick finds 51% and 65%, against 26% and 44% for a fixed depth. Depth misses by 27% in both.
- BC coast: 54% layer types, and the first pick does no better than a fixed depth.
- Scandinavia 52%, Alaska 49%, south of the equator 41%, Iceland 39%, the Alps and Pyrenees 36%. In none of these does the first pick clearly beat a fixed depth.
- Refit of the layer-naming step: 55.3% against 50.7% over all (95%: +1.9 to +7.2 points). It is clearly better in the Alps, Iceland and south of the equator, and clearly worse in the BC interior, so it failed the rule set for using it everywhere. Using it only in those three regions is a choice made after seeing this score. Weights: elsewhere/weights.json.
- Setting the depth to the measured one did not improve layer types (109 pits, 49% before and 48% after).

# Alaska near a snow station, December 28
Snow water at 13 SNOTEL stations, each hidden in turn, winters 2023-24 to 2025-26, 124 readings (typical miss, average miss capped at 100%): stations as now 39%, 48%; without 4% per 100 m 34%, 49%; adjusted by the nearest station's own snow 21%, 31% (95% for the change: miss -41 to +4 points, average -32 to -4). In the first version of this test, with 14 stations, ECMWF's own water missed by 65%.
Depth in 47 pits near 3 stations, full model: as now 30%, 48%; adjusted 27%, 40%; stations for temperature only 41%, 48%; no stations 35%, 48%; without 4% 33%, 42%. The 19 pits from the final score: as now 134%, adjusted 68%.

# Round 2 outside the lower 48, December 28 
- 1,208 new choosing pits run, 2,351 in all. Coastal BC, 279 new pits: types 55%, depth misses 28%, first weak layer 50% per marked layer. Another winter's pit there: 40%, 35%. Best fixed depth: 47%.
- BC snow pillows as a check on the four weather models, 116 survey courses: typical miss 21.0% to 20 to 21% on the winters used to choose, average miss no better. Left out.
- Grain types learned again (far.mjs), share matched on squares left out: Alps and nearby 31% to 55%, Iceland 40% to 59%, Alaska 53% to 59%, Southern Hemisphere 44% to 49%, Scandinavia 50% to 51%, coastal BC 55% to 55%, BC interior 65% to 62%, Rockies 66% to 67%. Used outside Canada only.
- First weak layer, 1,016 pits with a marked one, squares left out: main 56%, new 59%, best single depth 56%. Difference +3.4 points, give or take 1.6.
- Depth: Switzerland 17%, France 20%. Northern Spain 30% too shallow, Bulgaria 41%, Australia 57%. At Spencers Creek (Snowy Hydro's readings, 2017 to 2024) the model had 41% of the depth, and at Three Mile Dam, 1,460 m, about the right amount. With 2.2 times the snow the miss at Spencers Creek is 15%, and in 23 Australian pits 35%. The site code uses 2.4, between the two tested (2.2 and 2.6).
- Always guessing a region's typical depth does about as well on pits as the model does. Pits are dug where snow is a handy depth, so this says little about places with thin or deep snow.
- Slope: pit depths fit straight down, not square to the slope (power -0.51, -0.79 to -0.02, 1,828 pits).

## Final score of round 2, once, 588 locked pits (results-round2-final.txt)
"page" is the site at pull request 56, "new" is far.mjs with a new way of picking weak layers. Grain types: 51% to 58% overall, +6.8 points, give or take 1.0. South +16, northern Spain +38, Scandinavia +5, Alaska +2, and 17 pits in Switzerland, France, Austria and Italy -12. The new weak layer picks: 56% against 58% before, so they were dropped.
Pull request 58 changed the weak layer order after that. The page shows the same locked pits run through it, with nothing chosen from them: first weak layer 52% interior BC, 65% Rockies, 38% coast, 74% Alaska, 50% Scandinavia, 48% south.
Against the bar in PROTOCOL.md: interior BC, Alaska and the Southern Hemisphere pass everything. The Rockies, coastal BC and Scandinavia pass on types and depth only. The Alps group (82 pits, 55 from northern Spain) passed on paper, but stays closed because of the 17 pits from the Alps proper.
These 588 pits are now used. 398 of locked-round2.json are not.

# Round 3, December 28: the Alps, the Tatras, the Pyrenees and Norway
1,488 learning pits from LAWIS and regObs (new-pits), then 382 locked ones scored once (results-round3-final.txt).
- Learning pits, another winter's pit in brackets: types Alps 53% (44%), Tatras 52% (42%), Pyrenees 52% (39%), Norway 54% (42%). Depth misses: 24% (36%), 33% (32%), 22% (31%).
- Own grain types for a region, on squares left out: Alps 53.3% to 56.0% (give or take 0.5), Tatras 52.0% to 53.4% (0.9), Pyrenees no gain, Norway +1 (0.6). Used for the Alps and Tatras.
- Tatras: 30% too shallow, every winter. 1.6 times the precipitation brings the miss from 33% to 24%.
- Norway: regObs keeps a depth only when the pit reached the ground, about 58% of pits, which favors thin snow. The model reads 22% too deep on those (median pit is 0.82 of ours). With 150 pits that stopped short counted as lower limits, the median pit is 0.92 of ours. No change.
- Northern Spain: 30% too shallow, but all 125 learning pits are from one valley, so nothing was fitted.
- First weak layer on 214 Alps learning pits 55%, best fixed depth (30%) 54%.
- Final: Alps 149 pits, depth 22%, types 54%, first weak layer 68% in 37 pits (fixed depth 70%). Tatras 80, 19%, 54%, 77% in 13 (62%). Pyrenees 54, 22%, 52%, 54% in 13 (54%). Norway 99, 33%, 50%, 46% in 28 (50%).
- Against the bar: the Tatras pass everything. The Alps and Pyrenees pass on types and depth, and open with the plain warning about weak layers.
- The locked Alps pits are all from Austria (97) and Italy (52). The 17 round 2 pits from across the Alps, looked at again: types 36%, against 31% before. They are used, so this only shows that Switzerland and France are less sure.

# Layer order (pull request 68) outside the western US, December 28
The rule in `public/pit/order.mjs` names all layers of a pit together. It was learned in the western US, so it was run on 3,834 learning pits elsewhere, main (b1431a9) against main with that branch merged in. No locked pit was used. Full table: results-layer-order-elsewhere.txt. Scripts: o9.mjs (main), o8.mjs (with the branch), ordsc.py (score).
- New snow right under a crust: from 6 to 32% of pits down to 0 to 5% in every region but one of 21 pits. Real pits: 2 to 17%.
- Layer types with the rule as opened: Alps +0.5 points, BC interior and Rockies +0.8, but Tatras and Pyrenees -1.0, southern hemisphere -0.4, Scandinavia -0.3. Crusts have facets beside them too often: Alps 83% (real 67%), Scandinavia 90% (65%), Norway's regObs 81% (57%).
- Without the extra push for facets beside crusts (BESIDE 0): Alps +0.6, Scandinavia +0.3, south +0.3, Tatras -0.7, Pyrenees -0.3, and facets beside crusts Alps 64%, Scandinavia 69%, regObs 47%. A push the other way (-1) was no better on types and left too few.
- Advice given: BESIDE 0 where `place.air` is set, 1 elsewhere.

# To pick up from here
- Not offered yet: Iceland, Japan, northern Spain (30% too shallow, but all its learning pits are from one valley) and the eastern US. They need more pits, from more places.
- Switzerland and France have few pits of their own. The locked Alps pits were all in Austria and Italy.
- Weak layers beat a fixed depth in the Tatras, Alaska, interior BC and the south only.
- Unused locked pits: 398 of round 2, and the rest of new-pits-locked. round2-scored.json and round3-scored.json list the used ones. The pits themselves are not in the repo.

# Heat from the sky in the Alps and Finland, December 28
Asked by [snowpack-physics](../snowpack-physics/README.md): does an overcast value of 0.88 in place of 0.976 in `forcing.mjs` hold outside the western US? Checked against measured longwave at 11 MeteoSwiss mountain stations (990 to 3,571 m) and Sodankylä in Finland, November to May of 2022-23 and 2024-25, 121,313 hours, with the page's own forcing() and ECMWF weather. Nothing on the site was changed. Table: results-sky-heat-alps.txt. Scripts: sky-get.py, sky-force.mjs, sky-compare.py.
- **The page is too strong here too:** +13 W/m² on average in the Alps and +21 when overcast, +14 and +19 in Finland.
- **0.88 is right for the formula itself.** With the stations' own air temperature and humidity the average error goes from +20 to 0 W/m² in the Alps, and overcast from +28 to -2.
- **With the page's own air it overshoots a little:** -6 W/m² in the Alps, -7 in Finland. 0.91 to 0.92 has no bias there. The reason in the Alps is that the page's air is 1.6 °C too cold on average at these stations, -3.2 to -0.2. At Weissfluhjoch it is 1.6 °C too warm by day and 4 °C too cold at night. Some of these stations sit in valleys below the weather model's ground, so slopes may differ.
- The typical hourly error barely moves, 33 to 29 W/m², since most of it is cloud the weather model has wrong.
- Next: the cold air in the Alps needs its own check. The weights in `far.mjs` need a refit if the change goes in.

Data: MeteoSwiss (CC BY 4.0), Finnish Meteorological Institute (CC BY 4.0), ECMWF through Open-Meteo's archive.

# The sky heat fix and cold nights, on pits outside the western US, December 28
Tables: results-sky-heat-pits.txt, results-cold-nights-alps.txt. Scripts: run11.mjs, sky-pits.py, sky-relearn.py, nights-*.py.
- **ECMWF is too cold on mountain nights.** At 48 MeteoSwiss stations above 1,250 m, November 2024 to April 2025, taken to their height at 5 °C per km: about right by day (-1.2 °C below the model's ground, +0.3 well above it), 3 to 5 °C too cold at night, worst when clear. Valley floors and plains are closer. A correction from the hour and the cloud (+1.2 °C by day, +2.4 at night, up to +6.3 on clear nights) cut the error at slope, pass and summit stations left out of the fit from 4.5 to 3.2 °C.
- **0.88 alone, 531 pits from every region but the Tatras:** snow 12% too deep in place of 2% too shallow, melted layers go missing (13% of the pit, 17% today, 20% in real pits), layer types -0.9 points (give or take 0.5), Pyrenees -8.5 (2.0).
- **0.88 with warmer nights:** depth miss 29% as today, types -0.5 (0.4), first weak layer 55% against 57%. So today's two errors, too much heat from clouds and too little warm air at night, cancel out.
- **Learning the layer names again on each version** (528 pits, squares left out): today 54.6%, 0.88 54.6%, both 54.9%, give or take 0.4. So a full refit on 3,800 pits was not run, and these regions keep 0.976.
- **Interior BC and the Rockies** looked better in depth with 0.88 alone, so it was checked on 266 pits not in the 531: typical miss 26% to 22%, average miss -2.3 points (0.6), types -0.3 (0.3), first weak layer 61% to 65%. Used there now. The western US crust cutoff made types worse there (-0.7), so Canada's stays.
- On the 170 round 2 pits from there, with nothing chosen on them: interior 27% to 24%, Rockies 32% to 29%, types 62% and 68%.
- Austria's rain map keeps its 12% (pull request 78): the western US lost it because 0.88 replaced it, which is not so in the Alps.
- To try next: warmer nights with 0.88 are closer to the physics and may help the snow surface (hoar, facets near the surface), which these scores hardly see. The night error was measured in Switzerland only.
