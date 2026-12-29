# How the snow pit model is tested (written before any test result was seen)

**Model.** SNOWPACK (WSL/SLF, LGPL-3.0), run for flat ground and slopes at each pit's own steepness and aspect.
**Weather.** ECMWF 9 km hourly weather from Open-Meteo's free archive. Snow and rain amounts, and optionally temperature, come from the nearest SNOTEL stations.
**Pits.** SnowPilot pits from a public research collection on GitHub (MIT license), used for scoring only and never shown or shared. US West, December to April, slope 15 to 45 degrees, aspect given, dug to at least 85% of snow depth, 5 or more layers, 40 to 400 cm deep, a SNOTEL station within 25 km. At most 4 pits per station and winter.

**Tuning and testing are kept apart twice.**
- Tuning: 200 pits, winters 2018-19 to 2020-21, at 40% of the stations.
- Test: 600 pits, winters 2021-22 to 2024-25, at the other 60%. Run once, with settings fixed. Any later change is reported as such.

**Scores**
1. Snow depth: typical miss, and bias.
2. Weak layers: the layer the observer marked as a concern, or where a stability test failed, when its grains are facets, depth hoar or surface hoar. Found = the model shows such a layer within 10 cm or 10% of the snow depth, whichever is larger, after stretching the modeled depth to the measured depth. Shown beside the chance of a hit at random depths.
3. Of the weak layers the model lists, how many the pit has.
4. Crusts in the top metre, and facets or depth hoar in the bottom quarter: right or wrong, beside always guessing the commoner answer. By aspect.
5. Whole profile: share of the snowpack with matching grain type.
6. Aspect: does the model for the pit's own aspect fit better than the model for the opposite one, and than flat ground?

**Compared with**
- a real pit dug the same winter month in the same state, aspect half and elevation, but in another winter (a simple guess), and
- another real pit dug within 3 days, 5 km, 200 m of height and the same aspect. This is about the best any model could do, because pits differ from each other.

## Settings fixed before the test run (Dec 28, 2026)
Eight settings were tried on 100 tuning pits. None clearly beat the starting one, so it stays: sun as given, half of the stations' temperature correction, wind as given, 4% more snow per 100 m, and SNOWPACK's own new-snow density. SNOTEL did clearly help: without it the typical depth miss was 35 cm, with it 22 cm.
The list of weak layers was cut to the two clearest, with close neighbors joined. A longer list found more only because it covered more of the snowpack.
The test runs flat ground, the pit's own aspect and the opposite one.
One more simple guess is added: always naming the two depths, as a share of snow depth, that held the most weak layers in the tuning pits, with the same total thickness as the model names.
The bands of that last guess are thinned until they cover as much of the snowpack as the model's do, so that neither wins by naming more of it (guess.py). This was added before any test result was read.

## Second round (written after the first test, before the second)
First test: weak layers no better than the fixed guess, grain types no better than a pit from another winter, and a poor fit on south and west aspects. On tuning pits the reason showed: the model calls 42% of the snowpack facets where pits have 21%, mostly in the middle, while its own grain size, roundness and age do tell the types apart.
Change: a small statistical step turns SNOWPACK's numbers for each layer into the grain type an observer would most likely write, and a chance that the layer is a weak layer of concern. It learns only from pits at tuning stations in winters 2018-19 to 2020-21 (the 200 plus up to 400 more). Its size is chosen by cross-validation with whole stations left out.
It is compared with the same step given only depth, date and place and no snow model, to see whether the snow model adds anything.
Second test: up to 500 pits never used before, at test stations, winters 2021-22 to 2024-25. Run once.

Fixed before the second test: place and snow numbers together, penalty 0.01, trained on all 600 tuning pits. A crust stays when SNOWPACK has one and the step gives it at least 7%. In cross-validation layer types matched 66%, against 58% before. Finding weak layers did not improve with any version (74 to 76% found while covering half the snowpack), so the simple rule for listing them stays and now uses the new types.

## Second test result (run once, 487 of 500 finished)
Layer types 64% (56% before the step, 55% for a pit from another winter, 67% for a real pit nearby). Weak layers 66% found while covering 44%; the fixed guess found 77% covering 47%. South and west aspects still fit worse than the opposite aspect. See results/.

## Third round (written before any of its results)
Two aims. (1) South and west aspects: the model for the opposite aspect fits those pits better than their own. Tried on tuning pits only: less sun (70% and 85%), slopes run at half their steepness, and both together; the layer-naming step is refitted for the winner. The measure is grain type match on south and west pits, and on all pits. (2) Weak layers: rules built on dry spells buried by a storm, load above, softness, grain size and depth, alone and joined with the fixed depths. The measure is the share found less the share a random depth would find, against the fixed guess at the same share covered, with whole stations left out.
Third test: up to 500 pits never used before, test stations, winters 2021-22 to 2024-25. Run once.

Fixed before the third test. Sun: unchanged. On tuning pits, layer types on south and west pits matched 63.6% as is, 64.0% at half steepness, 64.9% with 70% of the sun, 64.4% with flat ground's snow, and separate naming for sunny slopes did not help. The best of these made the depth worse (typical miss 24% against 20%), so none is used. The 85% settings were not run to the end.
Weak layers: the two surfaces that end the longest dry spells, softer snow first, at least twice the tolerance apart. On tuning pits it found 81% while covering 47%; the best fixed guess found 80% covering 50%. On the second test's pits, which had already been used once, it found 83% covering 45%, and the fixed guess 79% covering 48%. Rules for depth, load, crusts and thin snow added nothing.
Third test: 435 pits. The guess to beat is 50% and 80% of the depth, as before.

## Third test result (run once, 425 of 435 finished)
Weak layers 79.0% found covering 46.5%; fixed guess 78.1% covering 49.2%: a tie (difference +0.9 points, 95% range -6 to +8). Layer types 64%, depth 19%. South and west still fit worse than the opposite aspect. No unused test pits are left except 165 near ones already well covered.

## Fourth round (written before any of its results)
Looser pit rules for weak layers only (any depth 40 to 450 cm, 3 or more layers, aspect given, a marked or tested persistent weak layer): 7,722 pits. Learning: tuning stations, winters 2018-19 to 2020-21. Choosing between ideas: tuning stations, winters 2021-22 on. **Locked for one final score: 1,147 pits at test stations, winters 2021-22 on, never used. Nothing about them is read until the method is fixed.** The page's present rule and the fixed 50% and 80% guess are scored on the same pits.
From here on a stricter count is shown too: the pick must be within the tolerance of the top of the marked layer, and also within 5 cm or 5%. A thick marked layer made the first count easy. Tuning so far (2,063 checking pits): a ranking learned from SNOTEL days alone found 47% with its first pick, the fixed depth 38%. A real pit nearby from the 14 days before found 43%, and adding such pits to the ranking added almost nothing.

## Overnight, Dec 28 (tuning pits only; the locked pits are still unread)
- Snowfall was one day late in every earlier run. Fixed. The third test rerun with the fix: depth 18%, layer types 64%, crusts 62%, base 72%, weak layers 78% against 78% for the fixed guess. Live.
- Weather, 200 tuning pits. Layer types are the same for all settings once the naming step is refitted (67 to 68%). Full station temperature (77,000 station days, one station left out: typical miss 1.4 C against 1.7 C at half) with 5 C per km finds more of the real crusts: 57% against 43%. Depth: stations 19%, PRISM 24% with a 16% shortfall, PRISM with 12% more and stations together 20% with the lowest mean miss (23.5%).
- Chosen: full station temperature, 5 C per km, PRISM raised 12% joined with stations within 25 km, the coverage thread's rain or snow rule with the rain put in the warmest hours of the day.
- Weak layers: a ranking learned from daily rain, snow and temperature only. First pick, 2,066 checking pits: 60% found covering 25% (fixed depth 50%), top of the layer 47% (fixed 36%). From the weather model alone 59% and 45%. On 554 pits with a real pit within 3 days and 5 km, the first pick found 60%, that pit's own first weak layer 59%. Three picks are listed, because catching more is worth more false alarms; three fixed depths catch as many, so the gain is in the order.
- Tried without gain: surface hoar nights, clear-night cooling, wind, humidity, sun, tree models, six density and melt settings.
- The observer step now also gives hardness and grain size (least squares on the same numbers). Whole stations left out, 591 tuning pits: hardness miss 0.74 steps against 1.07 for SNOWPACK's own and 0.80 for a real pit nearby. Size miss 0.49 in log mm against 0.61, nearby pit 0.50. The crust threshold stays at 0.07.

## Final score plan (written before the locked pits are read)
Fixed code: public/pit on branch claude/project-thread-4w1hul. The observer step is fitted on the 200 + 400 tuning pits plus 600 more pits, all winters 2018-19 to 2020-21. The ranking is fitted on 2,635 pits from the same winters. Locked pits: test stations, winters 2021-22 on, 1,147 pits, run on flat ground, the own aspect and the opposite one, scored once.
Reported: weak layer first pick and three picks (found, share of the depth covered, and top of the layer) beside the best fixed depths from tuning (60%; 50 and 80%; 25, 50 and 75%) and the rule now live; depth; layer types; crust; base; hardness; own aspect against the opposite one; and, where a real pit was dug within 3 days, 5 km and 200 m on the same aspect, that pit's score on the same pits.
- Joined pick (fixed before the locked pits): learned score + 0.3 log1p(age gap in SNOWPACK) - 0.18 x softest SNOWPACK hardness within 5 cm. First pick on 299 checking pits 60% found covering 24%, top 48%. The rule live now does nearly as well once the snowfall day and the new weather are in: 59% and 46%.
- NOAA's daily snow map (SNODAS), 1,405 tuning pits: its depth misses by 29%, ours by 18%. Blending 15 to 70% of it in does not help (bias removed: 17.3 to 18.1% against 17.6%). Left out.

## Final score, Dec 28 (read once; results/locked-test.txt). Live in PR 45.
First pick: 60% of marked layers against 48% for the best fixed depth (difference +12 points, 95% range +8 to +17). By pit: 69% against 57%, nearby pit 69%. Three picks: 91% against 93%. Depth 21%, 17% shallow. Layer types 59%, another winter's pit 53%, nearby pit 67%. South aspects fit worse than north ones in 77% of pits. The locked pits are now used.

## Fifth round (written before its runs)
South pits, tuning only (371, 120 to 250 degrees): the north side's snow, half the steepness, and 60% of the sun, each with the naming step refitted with whole stations left out. Flat ground already beats the own aspect there (62.2% against 61.2%), as it did on the locked pits.

## Fifth round, results (Dec 28)
- Sunny slopes at half steepness: +1.0 point of layer types on 357 tuning pits (+0.5 to +1.6), depth the same. Adopted. Flat +1.6 but fewer crusts right. 60% sun +1.8 but depth 4 points worse.
- Thin snow stretch, exp(.066 - .3 ln(H/1 m)) held to 1 to 1.35, fading in from 10 to 30 cm: 171 snow surveys 22.2% to 20.2% (capped mean 29.2 to 27.7). Tuning pits outside the US: Rockies 37 to 27%, BC interior 27 to 25%, Alaska the same. Adopted.
- 28 professional reports: first pick 13, one of three 19. Fixed 60% guess 3, three fixed depths 15.
- Winter history and boosted trees for the naming step: 63.7% to 64.8% in cross-validation. Not adopted. Depth is now about as close as a real pit nearby.
- The locked pits and the 641 pits elsewhere are used up. The next fair score needs new pits, from winter 2026-27.

## Sixth round, results (Dec 28)
- Thin crust (3 cm per block, p at least .07, hardness at least 3.5), chosen in cross-validation on 1,189 pits: types 63.7 to about 66%. Locked pits, second scoring: types 59.4 to 63.0, base 62.8 to 71.8, hardness .77 to .79. South with half steepness 54.7 to 61.2 (151), depth 21.4 to 20.1%.
- Ranking: neighbors summed with a triangle of .75 tolerance, chosen on 2,066 pits with noisy depth (67.9 to 72.0). wsub 66.2 to 69.2, locked 69.0 to 69.8.
- Rejected: boosted trees. +5 points with the true pit depth, 0 with modeled depth. Always test the ranking with modeled depth.
- Depth direction: .PRO heights are vertical. Power of cos(slope) in pit/model depth is .01 (-.30 to .34).
- One Idaho point, Jan 27, 2026, against a SNOWPACK run driven by weather stations there: 103 against 114 cm, melt-freeze base 57 against 59% of the depth.

## Seventh round, results (Dec 28)
All with the model's own depth. Weak layer order only.
- Extra SNOWPACK outputs per old surface (shear strength, stability indexes, deformation rate, critical crack length, grain size and sphericity, slab density and more), and the random forest of Mayer et al. 2022 (MIT license, 400 trees, read without running its file).
- Chosen on 391 tuning pits, tried once on 298 pits from 2021-22 on: the forest's five layer inputs refit on our pits, first pick 65.5 to 72.1 and 70.1 to 73.2. The forest itself picks the marked layer in 59% and adds nothing.
- On all 2,426 old pits, with stations and winters rotated out, that gain shrank. What was left fits in one term with nothing fitted: ln(grain size) - ln(slab density). First pick 66.9 to 68.4 (+1.6, 0.4 to 2.8), one of three 93.1 to 93.9. Site code: 1,145 pits 69.8 to 71.3, 303 pits 69.0 to 69.6, 598 pits 59.9 to 62.0. It replaces the terms for age gap and soft snow. Wyoming and Idaho lost 2 points, the other regions gained.
- Refitting every weight from scratch on all old pits did not help (66.0 to 67.1).
- Staged training, first pick on tuning pits and later winters against 72.1 and 73.2 for the five inputs: small network from scratch 67.8 and 66.8, pretrained on simulated snow 66.2 and 66.1, all stages 67.0 and 66.8. A model of what observers flag, learned on 7,976 other real pits, 54.7 and 54.4 alone, and no gain when added. Grading on any of three picks instead of the first: no gain.
- locked-round3.json: 337 western pits never run or scored, mostly more than 25 km from a SNOTEL station. Kept for the next final score.

## NASA SnowEx pits, a fresh test (rules written before any run, Dec 28)
SNEX20_TS_SP v2 and SNEX21_TS_SP v1: 233 pits at 52 sites (at most five a site and winter, picked by chance), December to April, 40 cm or deeper, not under trees, layers covering 85% of the depth, a SNOTEL station within 25 km. Slopes under 8 degrees run as flat ground. Scored once on the code of pull request 58: depth, layer types, hardness, crust in the top 100 cm, facets or depth hoar at the base, and density. They mark no weak layer, so that is not scored. Ranges come from resampling sites. They may be used to tune from here on.

Result: results/snowex-fresh-test.txt. The first scoring run read 10 pits only, because slopes of 0 degrees leave an empty slope profile. Reading the flat profile for those fixed it, and nothing in the model changed.

## Eighth round: where the misses come from (Dec 28)
- results/where-it-misses.txt: 2,046 scored pits by distance to a station, height difference, depth error, aspect, month, depth and region. Station distance matters little. The first pick (68%) is about as good as a second real pit nearby (69% on 289 pits).
- 169 snow surveys: water -2%, density +14%, depth -20% before the thin snow stretch. SnowEx density +13%.
- Tried on the surveys: Bellaire's new snow density (no change), Kojima's settling (much too dense), half the wind (depth closer, density not), viscosity times 3 (density +2%, depth -5%) and times 8 (too light).
- On 299 tuning pits: viscosity times 3 took the depth miss from 16.8 to 20.1% with the stretch and 18.2% without, types -0.2, first pick -1.5 (3.3 either way). Half the wind: 17.4%, types -0.2, first pick -1.0. Neither is used.
- April: 34% of types in 21 SnowEx pits. Naming the model's melted layers as melted gains 28 points there and loses 26 points on 14 spring SnowPilot pits, because the model melts through too early. Not changed. It needs spring pits to learn from.

## Lidar depth correction, checked at real pits (Dec 28)
The lidar check (multipliers fitted at Mores Creek, Idaho, better at 10 of 10 other place-winters) asked for one more test: does it lower the depth miss at pits? It does not. On 2,046 scored pits, depth after the thin snow stretch, weather stations resampled:
- Sun side and steepness: typical miss 16.4 to 17.2%, mean log miss +0.003 (-0.000 to +0.006). With only the 1,540 pits whose steepness was written down: 16.7 to 17.2%.
- Height above the 9 km area around it: 16.4 to 18.6%, clearly worse (+0.017, +0.009 to +0.025). The version fitted with wind, its height term included and its wind terms left out: 21.0%. The wind terms were not tested here, because pit positions are too coarse for them.
- Idaho alone, 112 pits: 15.3 to 12.9%, but the mean log miss did not change (-0.001, -0.015 to +0.014).
- The pits lean the same way as the lidar at about a third of the size: sun side -0.05 (-0.11 to +0.01) against -0.19, east +0.05 against +0.15. A likely reason, not tested: people dig where the snow is deep enough, and lidar sees the bare and scoured ground too.
Not used. Script: scripts/round7/lidar.py.

## Sunny slopes at full or half steepness, again (Dec 28)
Lidar found the depth at full steepness as close or closer (Idaho 17 against 22%, then 27 against 28%; other mountains 32 against 35%). With today's code, full steepness against half:
- 368 tuning pits: layer types -0.4 points (0.4 either way), first weak layer +3.2 (2.7), typical depth miss 18.4 against 18.7%.
- 191 other sunny pits, none shared: layer types -1.2 (1.0), first weak layer -2.1 (3.5), depth 17.8 against 16.8%.
The gain in weak layers did not repeat and full steepness lost on layer types both times. Half stays.

## Layers that make sense together (Dec 28)
Asked by a professional's review: no fresh snow under a crust, and facets nearly always above and below one.
- Cause: the naming step names each layer alone. Raw SNOWPACK has facets beside 90% of its buried crusts, the page 65%, real pits 80%.
- What the science says: facets near crusts are common, not certain (avalanche.org encyclopedia). Dry snow over a wet layer can facet within hours. One study that followed six crusts found facets at one (ISSW 2012, 084).
- order.mjs: the names of all layers are chosen together (Viterbi), from the naming step's chances per cm and ln(share) of what lies right under what in 3,152 pits. Those pits leave out the tv, wlock and round 3 sets, and winters after 2020-21. Chosen on 599 tuning pits: weight 1 per cm (.3 to 1 the same, 3 and more worse), 1 extra for facets beside a crust, 2 cm shown at least, new snow no older than 3 days right under a crust and 14 days anywhere.
- Crust cutoff: one 10% cutoff gave the best layer types (67.0%) but left north pits with half the crusts real ones have (25 against 44% in December and January). Now 7.5% facing north, 9% east, west and flat, 10.5% south: 43 against 44%, 53 against 45%, 67 against 74%. The check by aspect was the forecaster methods thread's idea.
- Outside the western US facets get no extra weight beside a crust, because real crusts have facets on a side less often there (Norway and Sweden 47%, Canada 51%, against 69% in the west counted the same way), and the cutoff is 10%. Scored that way by the coverage thread on 3,834 learning pits: Alps 57.1 to 57.7, Scandinavia 51.3 to 51.6, Norway regObs 53.9 to 54.2, south of the equator 51.8 to 52.1, Tatras 53.8 to 53.1, Pyrenees 51.5 to 51.3.
- Checked on 1,056 other pits, 152 sunny ones and 218 SnowEx pits, all scored before: results/layer-order.txt. Layer types up on all of them (+0.5 to +1.3). Crust yes or no in the top meter +1.1 on 1,655 pits, -2.6 on the sunny ones and -3.2 on SnowEx, each within chance.
- First pick and three picks: unchanged by design, they use the model's own grain sizes. A bonus for old surfaces next to a crust did not help the first pick (+0.8, -0.3 and -1.0, 1.3 to 2.7 either way), so it is not used.
- The page itself, opened at 12 places with saved weather for a real winter day, 9 sides each: new snow under a crust in 8 of 108 pits before and 0 after, crusts with no facets beside them 50 of 154 and 20 of 107.

## Burial dates and the weather before them (Dec 28)
Forecasters name a layer by the day it was buried and the weather that made it. The page now does the first and gives the weather as fact.
- Check: dates that observers wrote in their notes beside a layer, in about 3,400 western pits from the sets already run (the comments stay out of the repo). Notes about storm snow, test results and new snow were left out, 164 dated layers remained. Results: results/burial-dates.txt.
- 139 of them have a listed weak layer within 10 cm or 10% of the depth. Its burial date is within 2 days for 52%, within a week for 71%, with no lean early or late. A guess of the usual age gets 12 and 45%.
- A note's date can be the day a crust formed, not the day it was buried, so some of the misses are not misses.
- Weather words: cold (mean under -5 C) came before 63% of dated facets and hoar, 41% of crusts and 33% of rain crusts. Air above 1 C came before 80% of rain crusts and 53% of all listed layers. The model had rain before only 13% of the rain crusts, so the page never says rain or thaw made a layer. It gives the temperatures and mentions rain when there was some.
- The 65 dated Mores Creek layers used by the season chart test were not in this check: what we have for them is the day of the report and a depth, not a burial date.

## Two weather errors (Dec 28)
- Rain at -8 C: when the weather model has a day almost dry, its snow share came out as 0, and snow that gauges measured that day became rain. 1,284 days in 300 pits (4.3 per pit, 1.1% of all water), 57 after the fix. Now the air temperature counts as 0.3 mm of the model's water. Found because a burial date said "with some rain" at 32 F or colder.
- Sky heat: overcast .976 to .88, from the snowpack physics work (research/snowpack-physics), which found the snow melting 11 days early at SNOTEL stations.
- On 600 tuning pits (depth miss before the stretch, first pick, lean of the depth): today 19.0%, 66.8%, -6%. Rain fix 18.8, 67.0, -5. Both 18.2, 63.9, +4. Both without the 12% added to PRISM 17.9, 67.3, -2. The 12% had been making up for the heat, so it is gone.
- Real steepness on sunny slopes, again: layer types -2.4 points (0.9 either way) on 357 pits and depth worse. Half stays.
- Refits: the naming step learned again on 1,199 pits got 65.0% in cross-validation, and on 646 other pits it was no better than the old weights at the same share of crusts. The stretch learned again changed the miss by 0.1 points. Both stay as they were.
- Crust cutoff: less false melt means fewer model crusts, so the cutoff goes from 7.5 to 10.5% by side to 5% on every side.
- Not used to choose: results/weather-errors.txt. Depth from 3.9% too shallow to 1.1% too deep, average log miss .218 to .208, typical miss the same at 16%. Layer types +0.6 (0.5 either way), sunny slopes +2.0 (1.1), hardness a little better, base -2.1 (2.1). First pick unchanged, one of three about +1. On the tuning pits layer types changed by -0.4 (0.5), so the gain in types is small and unsure.
- These pits have all been scored before. locked-round3.json is still unread.
- Outside the western US only the rain fix applies. far.mjs was learned with the old sky and needs new runs first. Swiss and Finnish stations agree with .88 (research/local-data).

## Are the nights too cold in the western US? (Dec 28)
Asked by the local data work, which found ECMWF's nights 3 to 5 C too cold at Swiss stations. forcing.mjs moves only the daily mean to SNOTEL, so cold nights would leave warm days.
- 54 SNOTEL stations, 4,093 days from November on, in the winters of the tuning pits. Median error of the model at the station's height: low -1.1 C, high -2.8, mean -1.4. Clear days: -2.0, -3.6, -1.8.
- After the daily mean is moved: low +0.3, high -1.1 (clear days -0.1 and -1.5). So the days do not end up too warm. If anything they are a little cool, and SNOTEL sensors can read warm in the sun, so some of that may be the sensor.
- No change made. Script: scripts/weather-errors/night.py.
