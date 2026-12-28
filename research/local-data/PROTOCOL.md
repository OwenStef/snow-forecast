# How accuracy by distance is tested (written before any result was seen, Dec 28, 2026)

**Question.** How well can the winter's snow at a point be known when the nearest station is 5, 25, 50, 100 or more km away, and which source is best there?

**Truth.** Snow courses: snow water measured by hand by surveyors near the first of February and March, in the western US, Alaska and British Columbia. They are not SNOTEL sites, and as far as we know do not feed the sources tested. No snow pit is used.

**Compared, all through the same simple daily snow model (snow below 1 C, melt 3 mm per degree per day)**
- A. Weather model alone: ECMWF 9 km.
- B. What the site does now: up to 3 nearest SNOTEL stations, 4% more snow per 100 m. Tested with every station closer than a set distance hidden.
- C. The weather model scaled by how it did at the nearest stations this winter, with less weight the farther they are.
- D. PRISM, a daily 4 km US map of measured precipitation and temperature, read through ACIS. PRISM uses SNOTEL itself, so it is never scored at a SNOTEL site, only at snow courses.
- E. Averages of these.

**Kept apart.** Settings are chosen on winter 2020-21. Winter 2021-22 is scored once with settings fixed.

**Measure.** Typical (median) miss as a share of the measured snow water, and lean (bias), by distance to the nearest station still in use. Points with under 100 mm of snow water are left out of the shares.

## Fixed after winter 2020-21, before scoring 2021-22
Melt 1 mm per degree per day and snow below 1 C, for every source, because the weather model alone and PRISM both did best with it. C: 6 stations, weight 1/((km+10)(1+height gap/400 m)), trust falling by e^(-km/300), half of the stations' temperature difference. D: PRISM's water, 4% more per 100 m above its own cell height, with the weather model's temperature. E: 70% D and 30% C. The scores moved by about 1 point across the other settings tried, so the exact values matter little.
Second measure: daily water and temperature at SNOTEL stations, each hidden in turn, winter 2020-21 only, by distance and height gap.

## British Columbia (written before its results)
BC's own network of about 100 automatic stations, not in the site today. Truth: BC's manual snow surveys, January 20 to March 8. Methods and settings as above, with BC stations in place of SNOTEL. A station's snowfall is its precipitation gauge's running total, or its snow water where that is higher. Winter 2020-21 picks between B (nearest stations) and C (scaled weather model) and the distance cut. Winter 2021-22 is scored once.

Fixed after 2020-21: B within 10 km (17% miss against 26% for the weather model), the weather model alone beyond (27 to 35% against 33 to 50% for B).

Result: the rule did not hold up. In 2021-22 the BC stations did worse than the weather model within 10 km (34% against 27%), so they are not used.

The daily table was run again after finding that a SNOTEL day's amount is value(D) minus value(D-1), and with precipitation only. Season totals do not depend on this.

## Snow depth stations (written before any of its results)
Question: does the snow depth measured at stations around a point improve the estimate at that point? Each station is hidden in turn, on February 1 and March 1. Regions: Switzerland (SLF manual plots), Japan (JMA), the Northeast (ACIS stations, with PRISM as the water).
- A: the simple snow model alone, turned into depth with one density per region.
- R: A times how far the same model was off at the 6 nearest other stations that day, weight 1/((km+10)(1+height gap/200 m)), trust falling by e^(-km/100). Offset of 10 cm so thin snow cannot swing it.
- N: the weighted average depth of those stations, no model.
Density and the trust distance (50, 100 or 200 km) are chosen on 2020-21; 2021-22 is scored once. Stations are also hidden within 10, 25 and 50 km. Only points with 20 cm or more are scored. R is used in a region only if it beats A in both winters.

Result: R was better than A in all three regions in both winters, clearly in Switzerland and the Northeast, not clearly in Japan. Trust distance 50 km everywhere.
Addition, before its results: snow is lighter early in the season, so density is now set by date (January 1, February 1, March 1) from 2020-21, and January 1 is scored too. 2021-22 February and March had already been seen once.

Result with density by date: the gain mostly disappeared (Switzerland 20 to 21% and 31 to 28%, Japan 39 to 33% and 28 to 28%, Northeast 20 to 18% and 20 to 20%). It fails the rule above, so depth stations are not used.

# Overnight round, December 28 (written before its results)
Two inputs decide the snow amount once the map is used: how much more falls above the map cell's height, and whether it falls as snow.
**Learning winters:** 2020-21 and 2021-22, both already seen. **Final winter:** 2023-24, not touched until the method is fixed, scored once at hand-surveyed snow courses.

1. Height. Extra water above the cell: none, 1 to 5% per 100 m everywhere, or a rate read from the map itself (how water changes with height among the cells around the point), shrunk toward the common rate. Learned at SNOTEL gauges against their map cells, checked at snow courses.
2. Rain or snow. Truth: on SNOTEL days with 5 mm or more, the share that was added to the snow on the pillow. The temperature used is always for a station that is hidden. Tried: weather model with a fixed or a learned drop with height, neighbors' correction, the map's own temperature, wet-bulb instead of air temperature, and the weather model's own snowfall share. Errors are compared by whole stations left out.

Fixed before 2023-24 (learned on 2020-21 and 2021-22):
- Height: 4% per 100 m stays. At SNOTEL gauges 3 to 4% was best of 0 to 5%. A rate read from the map (0.5% + 0.43 times its own rate) was slightly better where the gap is over 150 m (6.3% against 6.9%), but not at hand surveys, so it is left out.
- M0: PRISM with 4%, and snow by daily mean temperature (all below 0 C, none above 2 C), melt 1 mm.
- M1: PRISM with 4%, snow share from p = logistic(-1.589 - 0.226 T + 1.018 ln((s+0.03)/(1.03-s)) + 1.845 g), then clip(2p - 0.3, 0, 1). T is the air temperature in the day's wet hours lowered 6.5 C per km to the point, s the weather model's own snow share, g the point's height above the weather model's ground in km. Melt 0.5 mm. All water times 1.09, because gauges catch too little snow.
- M2: M1, with this winter's snow water at the 6 nearest SNOTEL stations against the same model there (weight e^(-km/30 - height gap/600 m), pull toward the 1.09).
- Also shown: M1 with M0's melt and M0 with M1's factor, to see which part helps. Neighbors' temperatures did not help tell rain from snow (tried 9 ways), so none are used for that.
Use M1 only if its miss and capped mean are both better than M0's, and M2 only if both beat M1's.

# Pits outside the western US (written before any of its results, December 28)
Pits: SnowPilot pits outside the lower-48 west, given by the snow pit thread, for scoring only. Same rules as there: aspect given, slope 15 to 45 degrees, dug to 85% of the depth, 5 or more layers, 40 to 400 cm, place given to 3 decimals, at most 4 per 0.1 degree and winter. December to April, or June to October south of the equator. Winters 2017-18 to 2024-25. 2,939 pits.
Split: by map square of 0.25 by 0.5 degrees. 40% of squares are for looking and choosing (at most 60 pits per region, 548 in all). The other 60% are for one final run, with settings fixed.
Scores: depth (typical miss, capped mean, lean), layer types that match, weak layers found against the fixed guess (50% and 80% of the depth), crust in the top meter, facets or depth hoar in the bottom quarter. All from the page's own code.
First run: the live page as it is. Then changes to the data only: snow share rule, 4% more per 100 m above the weather model's ground, other weather models. The snow pit thread's layer steps are not tuned here.
Added before any score: some pits have a wrong position (sea, wrong sign). A pit is dropped when its written elevation is more than 200 m from the 90 m elevation map at its position, about 7% of them.

# Sharper weather models (written before its results)
Water and temperature from HRDPS (Canada, 2.5 km) against the ECMWF model (9 km) at British Columbia's hand surveys, January 20 to March 8 (and up to April 8), same simple snow model, snow share rule and 0.5 mm melt. Winters 2023-24 and 2024-25 are for choosing, 2025-26 is scored once. Then the same idea for Scandinavia (MET Nordic 1 km) and the Alps (ICON-EU 7 km). HRDPS is used only if its miss and capped mean are both better in the scored winter too.
Fixed before 2025-26 (British Columbia, 266 surveys): the mean of the daily water of four models, each raised 4% per 100 m from its own ground to the point: ECMWF 9 km, HRDPS 2.5 km, GFS 13 km, ICON 11 km. Temperature and the snow share rule from ECMWF. Melt 0.5. On 2023-24 and 2024-25: 21.0% miss, 25.8% capped mean, against 36.7% and 41.0% for the page's way today and 31.3% and 35.1% for ECMWF with the snow share rule and height. Also shown: ECMWF + ICON + GFS (works anywhere on earth) and HRDPS + ICON.

# NOAA's daily snow map, SNODAS (lower 48; written before 2024-25 is read)
On 2020-21 and 2021-22 SNODAS alone missed 20.2% and 23.6% at 1,273 surveys, PRISM with the new rule 16.8% and 17.0%. Fixed: 0.7 x ours + 0.3 x SNODAS (14.5% and 16.0%). Scored once on 2024-25. SNODAS takes in SNOTEL and may take in some surveys, so its score may be a little kind. Used only if both the miss and the capped mean are better than ours alone.

Results. British Columbia 2025-26 (208 surveys, scored once): page today 35.2% miss and 41.4% capped mean, ECMWF with the new rule 34.5 and 37.5, four models 20.9 and 27.1, ECMWF+ICON+GFS 24.6 and 30.3. Accepted. Lower 48 2024-25 (609 surveys, scored once): PRISM with the old rule 21.4 and 28.9, new rule 18.1 and 25.0, 70/30 mix with NOAA's map 17.2 and 22.7. Accepted.

# Averaging weather models elsewhere (written before its results)
Truth: total snow depth written in public pits outside the western US, any slope or layer count, 40 cm or more, only in the 40% of map squares meant for choosing, winters 2023-24 and 2024-25 (the models' archives start in 2023). Depth from the simple snow model with a density of 250 to 350 kg/m3 that grows from December to April. Compared per region: ECMWF alone, ICON, GFS, their mean, and with a regional model where there is one (HRDPS, ICON-EU, MET Nordic). The three-model mean is used everywhere if it beats ECMWF alone overall and is not clearly worse in any region with 30 pits or more.
Result at pits: three models 36% miss and 39% capped mean, ECMWF 36% and 38% (712 pits). No gain. Depth in a pit depends mostly on wind at that spot (Rockies pits hold about twice what falls), so pits can hardly tell the models apart.
Better truth, added before its results: snow depth at 84 Swedish stations and the Swiss study plots, and snow water at about 60 Alaska SNOTEL stations, on the 1st of January to April. Winters 2023-24 and 2024-25 for choosing, 2025-26 scored once. The average is used in a region if it beats ECMWF there in both.
Result for choosing: Switzerland, the average was worse than ECMWF alone (56% capped mean against 49%), so ECMWF stays alone there. Alaska, better (35% against 39%). Alaska goes on to 2025-26. At warm places in both regions the simple snow model holds far too much snow, so depth there is next tested with SNOWPACK itself, which melts snow properly: all stations, winter 2024-25, page as it is against the snow share rule and against 4% per 100 m.

# Final score outside the western US (fixed before it is run)
Pits: up to 80 per region, picked at random from the 1,597 kept aside (map squares never used for choosing). Model: the snow pit thread's branch at 6f0ffb2. Compared: that page as it is, and the same with a layer-naming step refitted on the pits for choosing (no longitude or latitude, with recent warmth added). The refit is offered for places outside the western US if layer types match better overall and in no region with 30 pits or more clearly worse. Also shown: a pit from another winter in the same region.
Fixed before the final run was read: refit on all 1,143 pits for choosing, features = depth, date from the season's start, aspect (mirrored in the south), snow depth, mean air temperature of the last 60 days, thaw of the last 30 days, and SNOWPACK's numbers; penalty 0.01; a modeled crust stays one when its chance is at least 12%. In cross-validation 54.9% of layer types match, against 52.5% as the page is, with the same crust score (65% right).

## Round 2, December 28: coastal BC, Scandinavia, the Alps, the Southern Hemisphere
Final pits: `elsewhere/locked-round2.json`, up to 200 a region, never scored before and in map squares that hold no choosing pits. Score them once, after every choice is made. Choose only on pits in the choosing squares.
A region passes on the same bar the page uses elsewhere (see `public/pit/places.mjs` and `tested.mjs`), fixed before scoring.
Bar, written December 28 before any scoring of round 2:
- Opens: grain types and snow depth both beat a pit from another winter in the same region, and the first weak layer beats the best single fixed depth (picked on the choosing pits).
- Opens with a plain warning on the page, like coastal BC and Alaska now: types and depth beat the other winter, weak layers do not.
- Stays closed: types or depth do not beat the other winter.
Weak layers are counted per pit (did the first pick land on any marked layer) and per marked layer. The page's earlier numbers are per marked layer.
Interior BC, the Rockies and Alaska were added to the locked round 2 set (110 a region at most) before any scoring, so the page's numbers there can be redone on the newer model.
Because the runs are slow, 85 locked pits a region (elsewhere/round2-scored.json, picked at random before any scoring) are scored in round 2. The rest of locked-round2.json stay unused for a later round.
Fixed before scoring round 2 (from choosing pits): best single depth for the weak layer, coast .35, Scandinavia .35, Alps .40, South .50, BC interior .35, Rockies .50, Alaska .50. Another winter's pit in the region matches this share of grain types and misses depth by: coast .40 35%, Scandinavia .39 35%, Alps .35 41%, South .37 40%, BC interior .54 28%, Rockies .54 33%, Alaska .43 37%. The code scored is far.mjs, observer.mjs, layers.mjs and local.mjs as committed on claude/project-thread-ubthlq, script finscore.py.

## Round 3, December 28: the Alps, Norway, the Tatras and the Pyrenees, from new-pits
Learning pits come from new-pits-learn.json only (newpits.py, seed 41: 900 Alps, 350 Norway, 150 Tatras, 88 Pyrenees). The final score uses new-pits-locked.json, picked by the same script with seed 42: 150 Alps, 100 Norway, 80 Tatras, 80 Pyrenees, not looked at before the method is fixed. Same bar as round 2. "Another winter" and the best fixed depth are worked out on the learning pits.
A change to grain types is kept in a region only when it does better on squares left out of the learning.

### Fixed before scoring (December 28, evening UTC)
- Grain types: Alps and Tatras get their own weights (LAWIS pits there counted 12 times). Left-out squares, share of the pit named the same: Alps 0.560 against 0.533, Tatras 0.534 against 0.520. Pyrenees and Norway: nothing clear, so they keep KIND.
- Depth: no change in the Alps (898 learning pits: miss 24%, lean +1%) or the Pyrenees (22%, +14%). The Tatras lean 30% too shallow, so they get more snow; the factor is chosen on learning pits only.
- Norway, regObs: a depth is known only for pits dug to the ground, which favors thin snow. Those read 22% too deep. Counting 103 pits that stopped short as lower limits, the middle is about 9% too deep. So the Norwegian depth score on locked regObs pits will look worse than the truth, and does not decide anything: Scandinavia is already open.
- Best fixed depth, from learning pits: Alps 30%, Tatras 30%, Pyrenees 35%, Scandinavia 40%.
- 80 locked Pyrenees pits were wanted, only 54 exist after the height check.
- Tatras: 1.6 times the precipitation from 1,000 m up (149 learning pits: miss 33% to 24%, lean -30% to -3%). Code frozen before any locked pit was scored.
