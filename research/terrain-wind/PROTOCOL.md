# Does the shape of the land make our wind forecast better?
Written December 28, 2026 (UTC), before any terrain number was compared with a forecast.

**Question.** At a place with no wind station, does adding terrain bring the daytime gust (highest, 6 AM to 6 PM) closer to what is measured?

**Data already in hand** (`wind-test/`): 90 mountain stations near western ski areas. Winter 2025-26 (9,957 station-days, each model's first hours) and September 26 to December 26, 2026 (7,233, real forecasts made the day before).

**Winter is for building. Fall is the final check and is scored once.**
**Whole ski areas are left out together.** A place is always forecast by a method that never saw a station within 15 miles of it. Otherwise a method can memorize stations.

**Compared, simplest first**
- A0. Today's average gust, as is.
- A1. A0 with one straight-line correction for everyone, plus the station's network (they measure differently). *This is the one to beat*: anything terrain wins over A0 but not A1 is only recalibration.
- B. A1 plus wind near 10,000 ft (700 mb, GFS). No terrain.
- C. B plus terrain without direction: height above the surroundings within 0.5, 1, 2, 5 and 10 km, height, slope, share of ground below.
- D. C plus terrain by direction: how sheltered the place is on the side the wind comes from, at 1 and 5 km.
- C and D are each fitted two ways: a straight-line method (ridge regression) and a tree method.
- Yardstick, not a candidate: a correction learned from the station's own past. It shows how much a local fix could gain at best.

**Terrain passes if, in winter and again in fall,**
1. the average miss is at least 5% lower than A1 *and* lower than B, with 95% of resamples of whole ski-area groups on its side,
2. exposed stations get better, not only the sheltered ones,
3. days measured at 45 mph or more do not get worse.
One version is picked on winter only, then scored on fall.

**Known limits set down first.** Few stations sit on true ridge tops. Fire weather stations measure at 20 ft, others at 33 ft. Terrain can't see trees. For lift holds, a lift with its own record already absorbs a fixed terrain effect, so terrain can only help there through direction, or at lifts with no record.

## Pilot result (winter only, December 28) and changes made because of it
85 of the 91 stations; six were dropped before scoring because their listed position and height disagree by over 60 m. Terrain did not beat A1 (5.75 mph at best against 5.78). The station's own past did, by a lot (3.60). 43 groups are too few to learn terrain from, so the full test uses many more stations. Fall is still unseen by any terrain method.

**Full test, fixed before its data was fetched**
- Stations: every fire weather (RAWS), state road and airport-type station in the 11 western states with gusts, at 3,500 ft or higher or with 1,500 ft or more of relief within 5 km, listed height within 60 m of the terrain map. Same bad-reading rules as `wind-test/PROTOCOL.md`.
- Same order of candidates, same leaving out of groups (now everything within 15 miles of the held-out station is removed from its training), same pass rule.
- Added: E, a correction borrowed from nearby stations (weighted by distance, height and likeness of terrain); F, E plus terrain.
- Also reported for the subset that matters most: stations within 12 miles of a ski area.

# Second question: can past misses at snow stations correct snow totals?
Written December 28, 2026, before any of it was scored. Earlier tests tuned the weights of the models. Nobody has tried a correction per place.
- Measured: daily water at SNOTEL stations in the West (the rise in snow water where it snowed, and the precipitation gauge), November to April.
- Forecast: the site's average with its day 1 weights, first hours of each run, midnight to midnight as the station day runs.
- **Built on winter 2024-25 only. Scored once on winter 2025-26.**
- S0 as is. S1 one factor for the whole West. S2 each station's own factor, pulled toward S1 when it has few storms. S3 a factor borrowed from the stations around it (distance and height), with that station and everything within 10 miles left out: this is what a ski area without a station would get. S4 S3 plus terrain (height above surroundings, height above the model's ground, slope facing the wind).
- Scores: average miss in water, and on days of 0.5 in or more measured or forecast. 95% range from resampling whole days.
- Passes if the average miss falls by at least 3% against S1, storm days fall too, and at least 5 of 6 months are better.

# Third question: does NOAA's new 3 km model (RRFS) help?
Written December 28, 2026, before any of it was scored. RRFS became operational in fall 2026. Open-Meteo carries it (`ncep_rrfs_conus`), the site doesn't use it. As-issued runs are kept from September 26, 2026.
- Water: 00 UTC runs at western SNOTEL stations, days 1 to 3. RRFS alone against HRRR, NBM and the site's average, then the site's average with RRFS added.
- Its weight is chosen on station days from September 27 to November 20 and scored once on November 21 to December 26. Passes if the average miss falls by at least 1% (the rule used for weights before) with 95% of resampled days on its side, and storm days don't get worse.
- Gust: 12 UTC runs the day before, the wind stations above, added as one more equal member. Same split, same rule.

Added before scoring the full wind test: E is reported twice, with everything within 15 miles removed (as for C and D) and with only the station itself and anything within 1 mile removed, because a real ski area may use a station 5 miles away.

## Picked on winter, December 28, before fall was scored
Winter, 1,987 stations, 223,629 station-days. Miss in mph: A1 5.21, terrain at best 5.08 (2.5% better, fails the 5% rule, and exposed stations did not improve). Borrowed from nearby stations: 4.77 (8.4% better). A station's own past: 3.56 (32% better).
- Version sent to the fall check: **E near** (borrowed). Also scored, as learned on winter and used on fall without refitting: the station's own past, and C tree so that the terrain answer is checked twice.

# Fourth question: limit, when and where for the snow correction
Written December 28, 2026, before these versions were scored. The uncapped version has already been scored on winter 2025-26 and fall 2026, so those are no longer untouched; the settings below are picked on winter 2024-25 only, by fitting on half its fortnights and scoring the other half.
- Settings: limit on the factor (10, 15, 20, 25, 35, 50% or none, either way); when (day forecast of at least 0, 0.1, 0.2, 0.3 or 0.5 in of water; the part above the threshold is what is corrected, so totals don't jump); direction (both ways, or raising only); where (all stations, or only those whose factor has the same sign in both halves of the winter).
- Pick: lowest miss on days with 0.5 in or more measured or forecast, among versions whose miss over all days is no worse than today's.
- Check, against today's forecast, winter 2025-26 and fall 2026 day 1, 2 and 3: storm-day miss at least 3% lower with 95% of resampled days on its side; all-day miss not higher; total no further from measured; at least 60% of the changed stations better on storm days.
- **Transfer, which decides whether it can go on a ski area page:** the same version, with a factor taken from another station within 5 km (3 miles) and 250 m of height. It must pass the storm-day test too. A gain at the station itself is not enough.
- If transfer fails, nothing is built into ski area totals.

## Result of the fourth question, and one more test before building (written before it was scored)
Picked: no limit, every day, every station. Passed at the stations and, for storm days, within 5 km. From 5 to 10 km fall day 1 failed, so 5 km and 250 m is the furthest a factor may be used.
All of that scored water. The site shows inches, and `forecast-backtest` found that too little water and too fluffy snow partly cancel. So more water could make inches worse.
- **Inches test:** NOAA daily observers (GHCN-Daily) in the West who measure new snow, within 5 km and 250 m of height of a SNOTEL station. Factor from winter 2024-25 SNOTEL. Main score: winter 2025-26, days with 6 in or more measured or forecast; and all days with any. Winter 2024-25 is shown beside it (observers were never used in the fit).
- Passes if the miss on 6 in days is lower with 95% of resampled days on its side, and the all-day miss is no more than 1% higher. If it fails, look at limits of 10 and 25% as an extra, labelled as such; nothing is built on the strength of those alone.
- Days 4 to 7: water at the stations as issued this fall, same storm test.

# Fifth question: water and snow density corrected together, judged in inches
Written December 28, 2026, before any of these versions was scored. `forecast-backtest` already showed that density alone fails and described winter 2025-26 totals; the 34 observers near SNOTEL have been scored with water alone.
- Measured: new snow in inches from NOAA daily observers (GHCN-Daily) in the West, at 5,000 ft or higher, or 2,500 ft or higher in Washington, Oregon, Idaho and Montana, with 60 or more reports. All of them, not only those near SNOTEL.
- Forecast: the site's average, day 1 weights, first hours of each run, over each observer's own 24 hours.
- **Fitted on winter 2024-25 only (October 28 to May 2). Checked once on 2025-26.** Observers are split in 5 groups by area, and a place is always scored by a fit that never saw its group.
- J0 today's inches. J1 one scale. J2 inches = c x (snow water)^a x (today's ratio)^b: a below 1 makes big storms denser, c above 1 adds water. J3 = J2 plus height. J4 = J3 with the snow water first multiplied by the SNOTEL factor (strength fitted) where a station is within 5 km and 250 m. J5 a small tree method on the same inputs plus month and region, as a ceiling.
- Fit target: the average of the miss on all days and the miss on days of 6 in or more measured or forecast, each as a share of today's.
- The simplest version within 0.5 points of the best in the winter 2024-25 cross-check is the one judged.
- **Passes on 2025-26 if:** the 6 in day miss is at least 3% lower with 95% of resampled days on its side; the all-day miss is not higher; the 6 in day total is no further from measured than today, or within 5%; at least 60% of places with 3 or more such days improve; and the 6 in day miss is still lower without the two places that have the most of those days.
- If it passes, fall 2026 as issued (days 1 to 3) is scored before anything is built.
Before scoring: only observers within 15 miles of a ski area or touring spot on the site (or within 5 km of a SNOTEL) are used, because most of the others are on the plains around Denver and Albuquerque.

Result: J5 met every condition on 2025-26 but one. Big-day totals went from 17% low to 19% low, so by the rule as written it does not pass. Fall 2026 is scored anyway, as a second independent check and not as a way round the rule. Written before scoring it: J5 trained on winter 2024-25 only, days 1 to 3 as issued, same scores, station groups held out.

Fall 2026 was not scored for J5. While it was downloading, J5 turned out to be exploiting the scoring rule (see results.md), so the run was stopped.

# Sixth question: should some models count more in the gust average?
Written December 28, 2026, before any weighting was scored. Known already: on fall day 1, NBM alone beat the equal average by 0.9% (to November 20) and 2.5% (after). So the late fall check is not fully fresh. Last winter's single-model scores have not been looked at.
- Forecast as the site does it: each model's highest gust from 6 AM to 6 PM, then a mean. Today all count the same.
- Candidates: G1 NBM counted 2, 3, 4, 6 or 10 times. G2 the site's snow weights for the West (day 1 list). G3 weights fitted for the lowest squared miss, none below zero, adding to 1, pulled halfway to equal. No scaling up or down: that would be a different change.
- Picked on September 26 to November 20, 2026, day 1, all stations. The simplest within 0.3 points of the best wins (G1 before G2 before G3).
- Checked on November 21 to December 26 (day 1), last winter (first hours, day 1), and days 2 and 3 of late fall.
- Scores: average miss, squared miss, and skill at calling 35, 45 and 55 mph with right and wrong calls counted (strong days are picked by the measurement or either forecast, never one of them). For all stations, those within 12 miles of a ski area, and exposed ones.
- **Passes if,** in late fall and last winter: the miss is at least 1% lower with 95% of resampled days on its side for all stations, and lower near ski areas too; skill at 45 mph is not lower; exposed stations are not worse; and days 2 and 3 are not worse.
- If it passes, the shift in the daily gust at the ski areas with hold odds or warnings is measured, because those were tuned on today's average.

Result: the pick (NBM counted 10 times) fails one condition, skill at 45 mph over all stations last winter (0.297 to 0.287). The runner-up on the tuning days, the fitted weights G3, met every condition in every check, but that was seen afterwards.
**Fresh test, written before its data was fetched:** G3, exactly as fitted on fall 2026 (`gw.py`), on December 1, 2024 to March 31, 2025, first hours, same stations and conditions. One candidate, scored once. If it fails, nothing changes. If it passes, it can be built.

Outcome of the fresh gust-weight test (scored once, winter 2024-25): passed every condition. Nights were added afterwards and were not part of the rules.

# Seventh question: can the strongest wind days stop coming out too low?
Written December 28, 2026 (night), before any version was scored. Known: on days measured at 45 mph the average says 41 and stations 53. Picking days by the measurement makes any average look low, so the first thing to look at is the opposite: when we say 45, what is measured?
- Tuned on winter 2024-25 (first hours). Scored once on winter 2025-26 (first hours) and on November 21 to December 26, 2026, as issued, days 1, 2 and 3. Stations 6 AM to 6 PM, as before. Station groups (by area) are held out as well, so no station is scored by a fit that saw it.
- L0 today's weighted gust. L1 a + b x L0. L2 matching the spread of L0 to the spread of what was measured (quantile matching). L3 a straight-line fit on all nine models plus how far they disagree. L4 a small tree method on the same inputs. L5 = L4 plus wind at 10,000 ft and its direction, which the site does not fetch, as a ceiling.
- Picked on winter 2024-25 with groups held out: lowest miss among versions whose skill at 45 mph is at least 0.01 higher than L0. The simplest within half a point wins. None: stop.
- Passes if, in winter 2025-26 and in late fall day 1: the miss is at least 1% lower with 95% of resampled days on its side, or skill at 45 mph is at least 0.02 higher with 95% on its side and the miss no more than 0.5% higher; near ski areas neither is worse; exposed stations are not worse; days 2 and 3 are not worse.

# Eighth question: do our ranges hold what happens?
Written before scoring. The site shows the lowest and highest model as a range for snow, and no range for gusts. A range is the honest answer to big days if the average cannot be raised.
- Count how often the measured amount falls inside the lowest-to-highest range, on days with 1 in or more forecast or measured, and how often it lands above it.
- Candidate: a range built from the average and how far the models disagree, set to hold 8 in 10 days (1 in 10 below, 1 in 10 above). Tuned on winter 2024-25, checked on winter 2025-26 and fall 2026 as issued.
- Better if it holds 75 to 85% in both checks, in light and big forecasts alike, and its score for ranges (pinball loss at 10% and 90%) is at least 5% lower than today's range, also near ski areas or above 6,500 ft.

Tuning result of the seventh question: the gust we show is honest. When it says 45 to 55, stations measure 49 on average; 55 or more, 58 to 63. So it is not too low. Days picked because they were windy always look underforecast. L2, the only version with better skill at 45 mph, raised the miss by 4% (7% near ski areas). By the rule, nothing is built to raise strong days.
**Seen along the way, so it gets its own rule before scoring:** L3 (straight-line fit) and L4 (small trees) miss by 5.5% and 6.5% less than L0 on winter 2024-25 with areas held out. Scored once on winter 2025-26 and late fall days 1 to 3. Passes if the miss is at least 1% lower with 95% of resampled days on its side in winter and late fall day 1, near ski areas lower in both, 45 mph skill not lower, exposed not worse, days 2 and 3 not worse. L3 wins unless L4 is over 1 point better near ski areas in both. The tuning data are first hours, so late fall, as issued, is the check that matters.

# Ninth question: can highs and lows be closer?
Written December 28, 2026, before any temperature was scored. Temperature also sets the snow level and snow against rain, and nobody has tested it here.
- Measured: daily high and low at western SNOTEL stations (midnight to midnight standard time). Forecast as the site does it: each model's temperature moved to the station's height by 3.6 F per 1,000 ft, its high and low, then a plain mean.
- Tuned on winter 2024-25 (first hours). Scored on winter 2025-26 (first hours) and fall 2026 as issued, days 1 to 3. Areas are held out as well.
- T0 today. T1 weights per model (none below zero, pulled halfway to equal). T2 = T1 plus one fixed shift for highs and one for lows. T3 = T2 with the shift depending on how far the station is above the model's ground, and on how high it stands above its surroundings (cold air pools in valleys). T4 a small tree method, as a ceiling.
- Simplest within half a point on winter 2024-25 wins. Passes if the miss is at least 3% lower for highs and lows in both checks with 95% of resampled days on its side, and days 2 and 3 are not worse.
- SNOTEL sensors are known to read a little warm or cold, so a fixed shift learned there must also help at a second kind of station (airport and road stations above 3,500 ft) before it is built. Weights alone don't need that.
- Rain or snow: temperature changes that pass are also checked on whether the snow water on days near freezing gets closer. If not, only the highs and lows shown change.

Eighth question, tuning and first check: today's lowest-to-highest range already holds 71 to 81% in both winters, evenly above and below. The fitted range scored 10% better (pinball) but held only 70% of forecasts over 10 in on 2025-26, outside the 75 to 85% rule, so it is not built. As issued this fall, today's range held 76 to 86% on day 1 and about 70 to 77% over days 1 to 5. That is worth telling people.

# Tenth question: does a better temperature make better snow?
Written December 28, 2026, before scoring. Each model's own temperature decides its rain, snow and fluffiness, and some models run 5 F or more too cold at night. Weather of the models is averaged after that.
- Measured: new snow in inches from the 365 observers (as in the fifth question).
- C0 today. C1 every model uses the same temperature: the plain mean of the models. C2 the same with temperature weights (from the ninth question, winter 2024-25). C3 halfway between a model's own temperature and C2.
- Picked on winter 2024-25: lowest squared miss among versions whose miss on days of 6 in or more (measured or either forecast) is not higher. Simplest within half a point.
- Checked on winter 2025-26 and on fall 2026 as issued, days 1 and 2. Passes if in both the average miss is at least 1% lower with 95% of resampled days on its side, squared miss not higher, skill at 6 in not lower, and big-day miss not higher.

Tenth question, tuning result: one shared temperature lowered the miss 1.7% over all days but raised it slightly on big days (+0.1 to +0.5%), so by the rule it stops there. Snow amounts, snow level and rain or snow keep each model's own temperature.

Ninth question, addition written before scoring: if weights pass for highs and lows, the hourly temperature gets the average of the two lists, provided it brings the daily mean temperature at SNOTEL stations closer on 2025-26 and fall days 1 to 3 by the same rule. Second network: 602 airport, road and fire weather stations, daily high and low from Iowa State, weights exactly as fitted on SNOTEL. There weights must not be worse near ski areas, for highs or lows. A shift for highs is built only if it helps there too.
Days 4 to 7 of the temperature weights (rounded lists), written before scoring: they are used through the last day on which highs and lows are both closer with 95% of resampled days on their side.

Ninth question, results so far: lows with weights pass everywhere (2025-26 -16%, fall days 1 to 7 -10 to -3%). Highs with weights alone fail in fall (-1.5%, +0.0%, +1.0%). A fixed +1.6 F for highs passes at SNOTEL (-15% winter, -6 to -8% fall) and now needs the second network.

# Eleventh question: should some models count more for snow on days 5 to 7?
Written December 28, 2026, before scoring. From day 5 every model counts the same today.
- Water at SNOTEL stations, as issued, days 5, 6 and 7. Tuned on forecasts for September 30 to November 20, 2026. Scored once on November 21 to December 26.
- D1 the site's day 2 to 4 list. D2 weights fitted for the lowest squared miss, none below zero, pulled halfway to equal, one list for days 5 to 7. D3 the ECMWF pair counted 2, 3 or 5 times.
- Simplest within half a point on the tuning days wins. Passes if the average miss is at least 1% lower with 95% of resampled days on its side over days 5 to 7 together, squared miss not higher, each day not worse, and storm days (half an inch or more, measured or by either forecast) not worse.

Eleventh question, result: D2 won on the tuning days (-1.9%) and failed the check (-0.6%, range -2.1 to +0.8%, storms +0.7%). Days 5 to 7 stay equal.

# Twelfth question: can last week's misses at nearby stations fix today's temperature?
Written December 28, 2026, before scoring. Like the wind correction from a station's past, but borrowed, because a ski area page is not a station.
- For each SNOTEL station: the average miss over the last N days (3, 7, 14 or 30) at the nearest K other stations (1, 3 or 8) at least 1 mile away and within 30 miles, times a strength (0.25, 0.5, 0.75 or 1), taken off the forecast. Lows start from the new weighted low, highs from today's average. Yesterday's reading is the newest used.
- N, K and strength picked on winter 2024-25 by lowest miss. Scored once on winter 2025-26 and fall 2026 days 1 to 3 (a day 2 forecast uses readings from one day earlier, day 3 two).
- Passes if at least 3% lower in all of these with 95% of resampled days on its side. Building it would mean saving every station's forecast and reading each day, so 3% is the least that is worth it.

Twelfth question, result: lows only 1.1 to 1.4% closer (fails 3%). Highs 5.5 to 13.6% closer (passes), but a plain +1 F gets the same (-5.7 to -11%), so past misses add little. What is left is whether that shift is real or the snow stations' sensors reading warm in the sun; the second network decides.

# Thirteenth question: do the western gust and low weights also help in the East, Midwest, Canada and Alaska?
Written December 28, 2026, before any data was fetched. Outside the West every model counts the same for gusts and lows.
- Nothing is tuned: the western lists exactly as they are on the site, so every season is a check.
- Stations: airport stations within 35 miles of a ski area on the site, in groups: Northeast (New England, New York), Mid-Atlantic, Midwest, British Columbia, Alberta, eastern Canada, Alaska. Highest gust and low of the local day; on days with no gust reported, the highest wind speed.
- Winter 2025-26 (first hours), and fall 2026 as issued, days 1 and 3 for gusts, days 1, 3 and 5 for lows.
- A group gets a list if in both seasons the miss is at least 2% lower with 95% of resampled days on its side, day 3 (and 5) is not worse, and for gusts skill at 35 mph is not lower. NBM and HRRR do not reach everywhere; where a model is missing the others share its weight.

Second network, result (602 stations, nothing refitted): lows with weights -6 to -17%. Highs with weights and +1.6 F: -18 to -27% in both winters, -14 to -19% this fall, near ski areas too. So the models' highs really are about 2 F too cold and the shift is not a snow station quirk. Both are built, for the highs and lows shown only: hourly temperatures, rain or snow and the snow level are left alone, because no gain in snow was shown. The high's change applies from 6 AM to 6 PM.

Thirteenth question, result (`results-other-regions.txt`). Highs were scored as well; that was not in the question, so they are held to the same rule.
- Gusts pass in Alberta and Alaska. They fail in the Northeast and Mid-Atlantic (too little gain), in the Midwest and eastern Canada (skill at 35 mph lower on day 3) and in British Columbia (skill lower in winter).
- Lows pass in the Northeast, British Columbia and Alberta. In the Midwest and Mid-Atlantic they gain 3.5 to 8% on days 1 and 3 but nothing on day 5, so by the letter they fail. They are used there on days 1 to 3 only. That is a change of mind after seeing the result, and is marked as one. Eastern Canada and Alaska fail.
- Highs pass in the Northeast, Mid-Atlantic, Midwest (17 to 32% closer) and Alaska. They fail in British Columbia, Alberta and eastern Canada.
- Elsewhere lists are used through the last day checked: day 3 for gusts, day 5 for temperatures.

# Fourteenth question: does the air higher up tell how fluffy the snow is?
Written December 28, 2026, before any of it was fetched. The site takes fluffiness from the temperature at the ground only. Published work (Alta) finds temperature and wind near 10,000 to 18,000 ft matter.
- Same 365 observers, same split: built on winter 2024-25 with areas held out, checked once on winter 2025-26.
- Inputs, all from the ECMWF model, averaged over the hours it snows: temperature at 700 and 500 hPa, humidity at 700 hPa, wind speed at 700 hPa; plus today's inches, snow water and the ground temperature ratio. The amount of water is not corrected.
- R0 today. R1 a straight-line formula for the log of inches per inch of water, fitted on days with 0.1 in or more of measured water-equivalent forecast. R2 a small tree method for the same thing. R3 = R1 without the upper air, to see what the upper air itself adds.
- Because the forecast has too little water in big storms, a ratio fitted to forecast water would hide that. So the ratio is fitted against the water the same observer measured, on days they reported both.
- Picked on winter 2024-25 by squared miss in inches, among versions with the 6 in day miss (measured or either forecast) not higher. Passes on 2025-26 if the average miss is at least 1% lower with 95% of resampled days on its side, squared miss lower, skill at 6 in not lower and the big-day miss not higher. Then fall as issued.

Fourteenth question, result: R1 (upper air) was picked and is the closest snow result so far on 2025-26: average miss -5.0% (-6.4 to -3.8), squared miss -8.7%, days of 6 in or more -3.2%, winter total from 5% high to 4% low. It fails one condition: skill at calling 6 in fell from 0.364 to 0.345 (fewer false calls, 103 to 68, but fewer right ones, 190 to 168). Not built as it is.
**One follow-up, written before scoring:** R1 lowers every total by about 7%, which by itself loses 6 in calls. R4 = R1 times one factor that brings its winter 2024-25 total back to today's total on the same days. Judged by the same conditions on 2025-26 (whose R1 scores are known, so this is a weaker check) and on fall 2026 as issued, day 1 and day 2, never scored with any of this. It must pass on 2025-26, and in fall the average, squared and big-day miss and the 6 in skill must all be no worse, with the average miss lower with 95% on its side on days 1 and 2 together.

R4 on 2025-26: average miss -3.3%, squared -8.0%, big days -4.4%, total +3%, but 6 in skill 0.348 against 0.364. By the rule it is not built. Fall is still scored, to know whether it is worth another try later in the winter. Cost to remember: it needs five more ECMWF values per place, and the free Open-Meteo limit has almost no room left, so it could only run where the site uses Open-Meteo's own program.

Fall, as issued (R1 / R4, days 1 and 2 together): average miss -4.4% / -2.0%, squared -6.2% / -4.8%, big days -4.7% / -6.1%, 6 in skill 0.272 to 0.250 / 0.258. The same picture as last winter: closer on average and on big days, slightly worse at calling 6 in. Not built. Worth one more test on January to March 2027 storms, which nothing here has seen, with the condition on 6 in skill fixed beforehand as "not worse with 95% of resampled days on its side", because 40 to 200 events are too few to judge a point estimate.

# Fifteenth question: should the snow mix be tuned on snow in inches, or on storms?
Written December 28, 2026, before scoring. Today's western weights were tuned on the water at SNOTEL stations over all days.
- 365 observers, inches, day 1 weights. Fitted on winter 2024-25, none below zero, pulled halfway to today's list. V1 lowest squared miss in inches over all days. V2 the same with days of 6 in or more (measured or today's forecast) counted 5 times. V3 lowest squared miss in water at SNOTEL stations, storm days (half an inch or more) counted 5 times.
- Picked with areas held out: lowest squared miss among those whose big-day miss is not higher; needs at least 1%. Checked on 2025-26 and fall days 1 and 2 as issued. Passes if in both the average miss is not higher, squared miss at least 1% lower, big-day miss not higher, and 6 in skill not worse with 95% of resampled days on that side.

V1 and V2 on winter 2024-25, areas held out: squared miss +0.2% and +1.0%, 6 in skill 0.312 to 0.306 and 0.308. Neither reaches the 1% needed, so neither goes to the check. V3 still to score.

V3 on winter 2024-25: squared miss +0.9%, big days +1.1%. Fails. Question 15 is closed: today's western snow weights stay, and 2025-26 was not opened for any of the three.
Gust mix in `steady`: tested by the lift hold thread and not better (wind-test/PROTOCOL-MORE-RECORDS.md). `steady` stays equal.

# Sixteenth question: should the 1.6 F added to western highs change with the season or with the kind of day?
Written December 28, 2026, before scoring. One fixed number is added today, whatever the month or sky.
- Fitted on winter 2024-25, SNOTEL and the 602 other stations pooled with equal weight, lowest average miss. M: one number per month, October to April (November to April where that is all there is), pulled halfway to 1.6. R: a + b times the forecast gap between high and low (a big gap means sun and dry air). Both on top of today's weights.
- Checked once on 2025-26 and on fall days 1 to 3 as issued, each network separately. Passes if the miss is at least 2% below today's high in all four, with 95% of resampled days on its side, and no more days 8 F or more off.

Question 16, result. M fails (no gain, +1.4% at the 602 stations this fall). R (-0.13 + 0.11 times the gap) is closer everywhere: 602 stations -5.5% in 2025-26 and -3.5% in fall, but snow stations only -1.2% and -2.0%, with 8 F misses 1.3 to 1.4% in fall. The rule asked for 2% in all four, so it is not built. Both networks agree in sign, so it is a fair candidate for January to March 2027.

# Seventeenth question: the same for western lows
Written before scoring. Nothing is added to lows today. Same fit (a + b times the gap between high and low), same data, same rule as question 16 for R, against today's low.

Question 17, result (1.84 - 0.12 times the gap): 602 stations -4.5% in 2025-26 and -2.3% in fall, snow stations -2.0% and -0.2%. Fails in fall at the snow stations. Not built. Days 8 F or more off were fewer in all four checks, so retest with question 16 on January to March 2027.

# Eighteenth question: fluffiness from the air higher up, on February to April 2024
Written December 28, 2026, before fetching anything. This stretch was never used here. ECMWF's upper air starts in late January 2024, so it is the only earlier one there is.
- Same 365 observers, February 1 to April 30, 2024. Same models from Open-Meteo's archive except NBM, which starts there in September 2024 and is taken from NOAA's own archive (00, 06, 12 and 18Z runs, hours 1 to 6). AIFS did not exist yet and is left out. Weights as on the site for day 1.
- Main candidate R4b: the R4 formula unchanged, fitted on both winters 2024-25 and 2025-26 with the observer's own area held out, scaled so its total on those winters equals today's. That is what would be built. R4 as fitted before (2024-25 only) is reported next to it but does not decide.
- Passes if, on these three months: average miss lower with 95% of resampled days on its side; squared miss lower; big-day miss not higher; 6 in skill not lower. Scored once.
- If it passes, fall as issued is scored with R4b as a second check (average, squared and big-day miss not higher). If it fails, the idea is closed until new storms have come in.
Noted before scoring: ECMWF rain and snow is missing in the archive on February 1, 2 and 20 to 29, and its upper air on February 1 and 2. February 1 and 2 are dropped. On the other days GFS water is used to average the upper air over the snowing hours. NBM from NOAA matches the archive we used before (one day compared: correlation 0.97, same mean).

Eighteenth question, result (22,442 observer days, 588 measured at 6 in or more): R4b average miss -0.4% (-1.9 to +1.0), squared -3.1%, big days -3.3%, 6 in skill 0.393 to 0.407 (right 275 to 293, wrong 96 to 116), total -8 to -5%. It fails: the average miss is not surely lower. Not built. The picture over four stretches: squared miss and big days better in all four (3 to 8% and 3 to 6%), 6 in skill up in two and down in two, average miss 0 to 3% lower.

# Nineteenth question: NBM's own inches of snow
Written December 28, 2026, before fetching. The site takes NBM's water and turns it into inches with the site's temperature rule. NBM also issues inches, made with several fluffiness methods that use the whole air column. That is one extra value per place, where question 18 needed five.
- N1: NBM's own inches take the place of the inches the site makes from NBM's water; other models as today. N2: today's total times (NBM's inches per inch of its own water, divided by the site's ratio) to the power k, on days NBM has 0.05 in of water or more, ratio held to 4 to 30; k = 0.5 or 1; scaled by one factor so the winter 2024-25 total stays today's.
- Picked on winter 2024-25 (365 observers): lowest squared miss among those with big-day miss not higher; needs at least 1%.
- Checked once on three stretches: winter 2025-26, February to April 2024 (NBM inches from NOAA) and fall 2026 as issued, days 1 and 2. Passes if squared miss is lower and big-day miss not higher in each of the three, and over the three together the average miss is lower with 95% of resampled days on its side and 6 in skill is not lower.

Nineteenth question, result. Winter 2024-25 picked N2 with k 0.5, scale 0.95 (squared -3.0%, big days -2.6%, 6 in skill 0.312 to 0.324). Checks: 2025-26 squared -5.7%, big days -3.7%; fall -1.4%, -3.1%; February to April 2024 squared +1.5%, big days +0.9%. All three together: average miss -1.0% (-1.9 to -0.1), 6 in skill 0.369 to 0.363. It fails (February to April 2024, and skill). Not built.

# Twentieth question: highs and lows by the size of the daily swing, second try
Written December 28, 2026, before fetching. Questions 16 and 17 were better in all eight checks but missed the 2% bar at snow stations. The bar is lowered here on purpose, because the change costs no extra data; in exchange it is judged on February to April 2024, which was never used for temperature.
- Same formulas and numbers, nothing refitted: high = weighted high - 0.13 + 0.11 x gap (instead of + 1.6). Low = weighted low + 1.84 - 0.12 x gap. Gap = weighted high minus weighted low.
- Same SNOTEL stations and the 602 others, February 3 to April 30, 2024. NBM from NOAA, no AIFS.
- Each is built if at both networks the miss is lower with 95% of resampled days on its side, the two networks average at least 2% lower, and days 8 F or more off are not more common.

Twentieth question, result. Both pass. Highs -4.3% (-5.2 to -3.4) at SNOTEL and -4.2% (-5.0 to -3.4) at the others, near ski areas -5.4%. Lows -2.2% (-2.8 to -1.6) and -2.1% (-2.8 to -1.4). Days 8 F or more off fell in all four. Last night's changes also held on these months: against equal weights, highs -30 and -22%, lows -15 and -14%.
Built for the West only. Before building: days 4 to 7 of fall as issued at SNOTEL must not be worse, or the new numbers stop at the last day that holds.

Fall days 1 to 7 as issued, SNOTEL: highs -1.2, -1.7, -1.9, -1.0, -0.5, 0.0, +1.4%, days 8 F or more off slightly more common (day 1 1.12 to 1.24%). Lows -1.0, 0.0, +0.1, -0.3, -0.2, -0.2, +0.4%.
Decision: highs built through day 5, day 6 and 7 keep + 1.6. Lows passed on February to April 2024 but gave nothing in fall from day 2 on, and the gain is under 0.1 F, so they are left as they are. That is stricter than the rule.
The site has 6 AM to 6 PM blocks, so the day's low is the lower of the day and the night after it (gap 16.2 F on average, against 16.0 from midnight to midnight; the night before gives 15.0).

# Twenty-first question: does yesterday's forecast for the same day help today's?
Written December 28, 2026, before scoring. Averaging a new run with the one before it often lowers the miss, and the site already has its own earlier forecast, so it needs no new data.
- Fall 2026 as issued, 00Z runs, western SNOTEL water, days 1 to 6: c = (1 - a) x today's forecast + a x the forecast from 24 hours earlier for the same day. Weights as on the site. a tuned per day (1, 2, 3 to 4, 5 to 6) on days before November 21 from 0 to 0.5 in steps of 0.1, lowest squared miss with storm-day miss (half an inch or more, measured or either forecast) not higher.
- Checked once on November 21 to December 26, and on the 365 observers in inches over the same late days. Passes for a day group if the average miss is lower with 95% of resampled days on its side, squared miss at least 1% lower, storm-day miss not higher and skill at half an inch (6 in for observers, days 1 and 2 only) not lower.

Result: every share of yesterday's forecast was worse on the tuning days, for every day group (day 1: squared +1.9% at 10%, +14% at 50%). Nothing went to the check.

# Twenty-second question: should the forecast lean further in the direction it is moving?
Written before scoring anything with it. The table above gets worse from the first 10%, which suggests the opposite sign could help: c = today + b x (today - yesterday), never below 0.
- b tuned per day group from 0.1 to 0.5 on the same days before November 21, same pick rule. As a control the same is done with a plain factor on today's forecast (1.00 to 1.15), so that a general dry lean is not mistaken for a trend.
- Checked once on November 21 to December 26, on SNOTEL water (all groups) and on the 365 observers in inches (days 1 and 2). Same pass conditions as question 21, and it must beat the control on squared miss on the check days.

Twenty-second question, result. On November 21 to December 26 the trend was worse on day 1 (miss +1.5%, squared +2.9%), about even on day 2 and days 5 to 6, and closer on days 3 to 4 (squared -2.1%, miss -0.6%, -1.8 to +0.5) but not surely. No group passes. Not built. The plain factor lowered squared miss on days 2 to 4 at SNOTEL gauges but raised the average miss, and an earlier test already showed that more water does not carry over to inches.

# Twenty-third question: ensemble averages on days 4 to 7 of snow
Written December 28, 2026, before fetching. A single run is close to a coin toss late in the week; the average of many runs of one model usually misses by less. The site already fetches both ensembles (ECMWF 51 runs, GEFS 31) once a day for its storm odds in the West, so using their average costs no extra calls.
- Fall 2026 as issued, 00Z runs, western SNOTEL water, days 4, 5, 6 and 7. GEFS average from NOAA; ECMWF average of the control and 25 runs from its open data, 6Z to 6Z (gauges are read about 8Z).
- c = today's average with the two ensemble averages added as two more models, each with weight k, k in 1, 2, 4, 8 or only the ensembles. k is tuned per day on days before November 21: lowest squared miss with storm-day miss (half an inch, measured or either forecast) and skill at half an inch not worse.
- Checked once on November 21 to December 26. A day passes if the average miss is lower with 95% of resampled days on its side, squared miss at least 2% lower, storm-day miss not higher and skill at half an inch not lower. Then inches at the 365 observers on the same days must not be worse (average miss and big days) before anything is built.

# Twenty-fourth question: snow near freezing in the Northeast, Mid-Atlantic and Midwest
Written December 28, 2026, before fetching. The PowderBench comparison found our inches there 1.25 to 2.2 times the measured snow this fall, mostly at 0 to 4 C, with water only 8 to 10% high.
- Observers who measure new snow (GHCN-Daily, CoCoRaHS included) within 35 miles of a ski area on the site in these three regions, the 450 highest above sea level at most, so they sit closer to ski area heights. All 11 models, weights as on the site for day 1 (equal here).
- What can change, for these regions only: the end of the snow line (no snow above E: 2.5 C today, or 2, 1.5, 1, 0.5; all snow 2 C below that), the inches per inch of water at 0 C (10 today, or 9, 8, 7, 6) and its floor (8 today, or 6, 4). The slope with cold (0.55 per C) and the cap of 18 stay.
- Tuned on winter 2024-25 with areas held out: lowest squared miss, among those with average miss and big-day miss (4 in or more, measured or either forecast) not higher.
- Checked once on winter 2025-26, February to April 2024 (no AIFS) and fall 2026 as issued (days 1 and 2). Passes if in each the average miss is lower with 95% of resampled days on its side, big-day miss not higher, and skill at 4 in over all three together not lower. Each region is then looked at alone: one where the average miss or big-day miss is higher over the three together keeps today's rule.
- Also reported at -3 C and colder, and at the third of observers highest up, because that is where skiers are. If those get worse, the change is not built.

Twenty-third question, result. Every weight on the ensemble averages was worse on every day on the tuning days (weight 1: squared +0.8 to +2.5%; ensembles only: +9 to +23%). The runs are on a 25 km grid with low mountains, and an average smooths storms out. Nothing went to the check. (The ECMWF average used 15 runs, not 25: the archive refused that many requests.)

**Question 24, change before any check was opened.** On winter 2024-25 the best registered set (no snow above 1.5 C, 8 to 9 inches per inch at 0 C) was 12% closer on average and 14% in squared miss, but lowered the total from 13% high to 17% low and skill at 4 in from 0.299 to about 0.24. The reason is visible on the same winter: below -6 C our inches are 18% too low, while near freezing they are 1.5 to 4 times too high. So the slope with cold is freed as well: 0.55, 0.8, 1.1 or 1.4 more inches per inch for each C, cap 18 or 22, floor 5; inches at 0 C 10, 9, 8 or 7; no snow above 2, 1.5, 1 or 0.5 C. Same winter, same pick rule, with one condition added: skill at 4 in not lower on the tuning winter. The checks and their conditions stay as written.

**Question 24, result.** The pick (no snow above 2 C, 7 inches at 0 C, 1.1 more per C colder, cap 22) was 7%, 20% and 34% closer on average on winter 2025-26, February to April 2024 and fall, 12% over all three, with the total from 21% to 4% high and skill at 4 in 0.411 to 0.414. It fails two conditions: big days in 2025-26 +0.4%, and days averaging -3 C or colder got worse (+4.3%, squared +17.5%), which the rule said would stop it. Not built.

# Twenty-fifth question: the same, but leaving cold snow alone
Written after seeing question 24's checks, before fetching or scoring anything below. The gain was all near freezing and the harm all in the cold, so the cold part is not touched.
- At -3 C and colder the site's rule stays exactly as it is. Above -3 C the inches per inch of water fall in a straight line from today's 11.65 at -3 C to r0 at 0 C (9, 8, 7 or 6) and on at the same slope to a floor of 5. No snow above E (2, 1.5, 1 or 0.5 C), all snow 2 C below that.
- Tuned on winter 2024-25 only, same conditions as before (squared miss lowest; average and big-day miss not higher; skill at 4 in not lower).
- **Decided on November 1, 2023 to January 29, 2024**, which nothing here has used: same observers, the models Open-Meteo has for it (no ECMWF, no AIFS; ARPEGE and CMA only from late December) plus NBM from NOAA. Passes if the average miss is lower with 95% of resampled days on its side, squared and big-day miss not higher, and skill at 4 in not lower.
- The three stretches already opened must also hold (average miss lower, big-day miss not higher in each), but they count as seen. A region where the average or big-day miss is higher over all four check stretches together keeps today's rule.

**Question 25, result: passes.** Tuning picked no snow above 2 C and 9 inches per inch at 0 C (the only set that did not lower skill at 4 in on winter 2024-25).
- Deciding stretch, November 2023 to January 2024 (30,991 observer days): average miss -13.2% (-16.2 to -9.8), squared -20.3%, big days -10.6%, skill at 4 in 0.385 to 0.398, total from 26% to 10% high.
- Seen stretches: 2025-26 -6.4%, big days -2.5%; February to April 2024 -14.8%, -12.2%; fall as issued -23.5%, -19.6%.
- All four: -10.4% (-12.0 to -8.9). Northeast -11.1%, Mid-Atlantic -12.5%, Midwest -8.0%, big days closer in each. Observers above 2,300 ft -9.2%. Days at -3 C or colder unchanged.

# Twenty-sixth question: does the near-freezing rule of question 25 also help in Canada and Alaska?
Written December 28, 2026, before fetching. Nothing is tuned: the same rule (no snow above 2 C, 9 inches per inch at 0 C, floor 5, unchanged from -3 C down).
- GHCN-Daily stations with new snow within 60 miles of a ski area on the site in eastern Canada, British Columbia, Alberta and Alaska, at most 150 each, highest first. Alaska with its 70% cut.
- Canadian days end at different hours at different stations. The hour is chosen per station from its rain and snow water against the forecast water (never from snow), among 0 to 23 UTC in steps of 6 hours and one day either way.
- Winters 2024-25 and 2025-26 and February to April 2024 (first hours; NBM only from fall 2024). A region gets the rule if the average miss over the three is lower with 95% of resampled days on its side, big-day miss (4 in) and skill at 4 in are not worse, and the total does not move further from measured. At least 40 stations and 300 big days are needed to decide.

Question 26, result (three winters, first hours).
- Eastern Canada, 57 stations, 1,000 big days: average miss -8.8% (-10.4 to -7.2), big days -5.3%, skill at 4 in 0.331 to 0.340, total +15 to +5%. Passes. Built.
- British Columbia, 91 stations, 456 big days: average miss -14.0%, big days -7.4%, total +49 to +24%, but skill at 4 in 0.296 to 0.295. Fails by a hair. Most stations are in valleys, far below the ski areas (half below 150 m), so it is left as it is.
- Alberta: 9 stations, too few. Total moved from 12% to 17% low, so not promising.
- Alaska: 30 stations, too few. Average miss -10%, but big days +1.9% and the total from 1% high to 17% low.
