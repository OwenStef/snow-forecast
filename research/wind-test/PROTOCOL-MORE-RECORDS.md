Written December 28, 2026 (UTC), before joining any of these records to wind.

New records
1. Palisades 2021-22 and 2022-23 (tahoe-lift-rulebook). Winters 2018-19 to 2020-21 are left out: they list only 5 to 8 lifts a day, mostly the ones held, so their hold rate is far too high.
2. Whistler Blackcomb, from saved lift status (2019-20, "hold" is its own status) and lift opening alerts (Dec 2014 to Mar 2021, opened or not, no reason given).
3. Winter Park (1 hold day) and Mt. Bachelor (16 days): counted only. Too few to fit.

Gust for old winters: `steady` worked out from NOAA's HRRR for the same day, by a line fitted on winters where both exist. Used for tuning only, never as proof for days with real site gust.

Palisades
- Same curve shape as now, same outcome as PROTOCOL-CHANCE.md (wind holds only).
- Judged on days from November 2023 on, with real site gust, own week left out: curves tuned with the two older winters added, against curves tuned without.
- Replace the current curves only if the average miss is lower (log score and Brier) and December 2026 isn't worse.
- A lift not shown now is added only if it meets the bar already in use: 15+ hold days since 2023, better than its usual rate in 90% of week resamples on left-out weeks, sums within 25%, not worse than usual in December 2026.

Whistler
- Same bar, on hold days. An alert record of "never opened" is used only if, in 2019-20 where both exist, it matches wind holds.

Mammoth, Heavenly, Kirkwood, Deer Valley
- Site gust, with and without direction, against today's warning. Same 90% bar.

Weighted gust: the site's new western weights applied to `steady`, against equal weights, same lifts and days. Switch only if better in 90% of week resamples.

Added after comparing the two Whistler records with each other, before any wind was joined
- "Hold" there is not a wind hold (the beginner Olympic chair shows it on 56 of 74 days). It never matches "never opened". So Whistler has no wind hold record and gets no hold chance.
- One look only, for understanding: does wind explain days when the upper lifts never opened, after each lift's first opening day of the winter? Reported as "stayed closed", never as "held".

Added after the Whistler look: wind explains a lot of the days its upper lifts never opened (Peak: 1% of days under 20 mph at 10,000 ft, 69% over 50). So Whistler gets a second test, for a different number: the chance a lift stays closed all day. Written before the site's own gust was tried there.
- Records: opening alerts, Dec 5 to Mar 31, five winters 2016-17 to 2020-21, from the day after each lift's first opening that winter. Reasons aren't given, so the wording on the site must say "stays closed", not "wind hold".
- Input: `steady` worked out from HRRR, by a line fitted on 2023 to 2026, as at Palisades. Must follow the site's gust at r 0.85 or better.
- Bar for each lift: 15+ closed days; better Brier than its usual rate in 90% of week resamples on left-out weeks; also with each winter left out in turn (better on average); sums within 25%; and with real GFS forecasts from January to March 2021, better than usual on the days ahead it is shown for.
- "Any" = at least 2 of the lifts that pass. Same tests.
- Any lift status saved at Whistler since 2023 is a last check: not worse than usual.

More mountains. Written before counting their holds against wind.
- The status archive already used also covers about 45 more mountains (Stowe, Killington, Stratton, Sugarbush, Tremblant, Loon, Mount Snow, Wildcat, Whistler and others), Nov 2025 to April 2026 and December 2026. Same labels and bar as PROTOCOL-CHANCE.md: hold = marked wind hold where named, else on hold. A resort's "hold" is trusted as wind only if its holds rise with wind.
- Shared model: all mountains and lifts together, each lift with its own level. Kept for a mountain only if, on its own left-out weeks, it beats a model fitted on that mountain alone.

Added after the first run at the new mountains (17 tested; results in results-more-mountains.md)
- The live Sugarloaf chance ran far too low last winter (said 12 hold days, 41 seen of 102), because its old records look once or twice a day. Its curves are to be refitted on last winter's 15-minute records, old records helping only through one shared shift. Same for Sunday River (said 8, 20 seen of 88). Same bar, on last winter's left-out weeks and December 2026.
- Shared model: one steepness and ceiling for all eastern mountains against each mountain's own. Same bar.
- A hold counts only if it is seen in 2 or more checks, if that changes little; otherwise as before.

Rules for choosing, written after seeing those scores
- Something not on the site yet must pass every part of the bar, December included.
- Something already on the site stays, on whichever curve does better on last winter and December together (each week left out). The live Maine curves fail the "sums within 25%" part, so the refit replaces them if its average miss is lower.
- Whistler: retuned on all its winters, 2016-17 to December 2026, each week left out. The Showcase T-bar has been replaced by a chair, so it is left out.

After the shared model was run on all 22 mountains with 8+ hold days: Big Sky passes for the whole mountain (27 hold days, better than its usual rate in 96 to 98% of resampled weeks over 4 ways of splitting the weeks, 26 said, December better than usual), with Lone Peak Tram and Shedhorn 4. No warning exists there, so the usual rate is the rival. Mammoth, Heavenly, Kirkwood and Deer Valley still do not beat their warning (12 to 75%), with or without direction.

# Overnight, December 28 (written before any of these were scored)
1. Audit: every live chance against its newest records (since November 2025), day by day, with the numbers the site would have shown. A place is off if the sum said is outside 75 to 125% of the sum seen, or it is worse than its usual rate. Off places are refitted under the rule already written for things on the site.
2. Extra inputs, all mountains together, each week left out: gust during lift hours (8 AM to 4 PM) instead of 6 AM to 6 PM; strongest hour; new snow that day; low temperature; month. Each mountain keeps its own level. An input is kept only if the average miss falls in 90% or more of week resamples AND in December 2026. Several inputs are being tried, so a pass at 90 to 95% is called weak and is run again on 4 other ways of splitting the weeks; it must pass all.
3. Near misses are then retested with whatever passes. No new tests are added for a mountain because it failed.

Result of 2: the day's low temperature passed on 22 mountains (96 to 98%, 3 splits, December better). Snow in the 24 hours before opening just missed (84 to 90%). Morning and afternoon gust apart is weak (90 to 97%, small). Written now, before looking: cold, and cold with snow, are tested again on records that had no part in this: Palisades 2023-24 and 2024-25, Whistler 2016-17 to 2020-21, Sugarloaf 2020 to 2022 and Sunday River 2020 to 2023. The effect must have the same sign and lower the average miss at the size fitted on the 22 mountains, on those records together.

Result on older records: cold lowered the average miss a little (0.0780 to 0.0774, 83%), but not at every mountain, so it is not used everywhere. Lift by lift at 15 mountains, two effects stand out: new snow at Snowbird and Park City (better in 100%), cold at Stowe (99%) and Sunday River (93%, and 99% on its older records). These were picked from 30 comparisons, so about 3 would pass 90% by luck; the four above are kept because they are far past it or repeat on separate records. All others are dropped, Whistler snow included (94%, but worse this December).

Next, same bar as always, for Snowbird and Park City with gust and new snow together: 15+ hold days, better than the usual rate in 90% on left-out weeks, sums within 25%, December not worse. New snow must be the site's own number (snow for the day before, 6 AM to 6 AM, mid mountain), worked out the site's way. Holds there can be for avalanche work, so the wording must say "on hold", not "wind hold". Forecast check: real runs made 1 to 5 days ahead, December 7 to 27.

Result: wind plus new snow passes at Park City (28 hold days, better than usual 99%, December 0.141 to usual 0.190 one day ahead) and Snowbird (24 hold days, 98%, December 0.258 to 0.272), and at two Snowbird lifts, Baldy and Mineral Basin. Wind alone fails at both. Park City's single lifts have under 15 hold days, so they stay off. The steepness of snow hit the limit of the search, so the final fit gives snow its own free strength. Solitude and Deer Valley get the same test. Cold at Stowe and Sunday River: same test with the day's low in place of snow, against the live curves' form (gust only), 90% on 4 of 4 week splits.

Result: with its own free strength, snow still passes at both Utah areas (figures unchanged). Solitude has 1 hold day and Deer Valley is better without snow. Cold passes for Stowe's lifts (99 to 100%) and for any two lifts at Stowe against its live curve (92 to 97%). At Sunday River it reached 90% on only 2 of 4 splits against the live curve (86 to 91%), and its single lifts failed (78 to 85%). One more form, the last one for Sunday River: the eastern mountains keep one shared steepness and ceiling, as they do on the site, and only Stowe and Sunday River get their own strength of cold. Same bar, 90% on 4 of 4 splits.

Correction while testing: the first shared run held only Stowe and Sunday River, because the other mountains had no lows worked out. It was thrown away and rerun with all ten. Result: Sunday River 95, 90 (89.6), 97 and 91%. That is 3 of 4 splits, so by the rule cold stays off there. At Stowe the chance for any two lifts passed the splits, but did worse than the live curve in December (0.080 to 0.069), so it stays as it is too.

Stowe's lifts with cold: better on all 4 splits (97 to 100%) but worse on this December's forecasts at every lead (0.097 to 0.088 a day ahead). By the rule cold is used nowhere.

326-resort feed, November 20 to December 27, 2026, half-hour checks, 9 AM to 4 PM: hold days with a lift running were Timberline 17, Whiteface 10, Mission Ridge 10, Gore 9, Belleayre 9, Purgatory 9, Mt. Hood Meadows 8, Arizona Snowbowl 7, Jay Peak 6, Cannon 5. Timberline marks lifts "hold" for half an hour most mornings, so its count is not wind. Two or more lifts: 5 or fewer days at each of the others except Timberline. None is ready.

Next: gust plus new snow, both worked out the site's way, at Kirkwood, Mammoth, Heavenly, Jackson Hole, Crystal, Mount Snow and Palisades. One try each, whole mountain only. To go on the site: 15+ hold days, better than what the page shows now (the warning, the live curve, or the usual rate) in 90% on 4 of 4 week splits, sums within 25%, December no worse than what it shows now. Seven tries, so one could pass 90% by luck in about half of such rounds: a pass at 90 to 95% also needs snow to help in the same direction in December.

Result: Kirkwood passes (30 hold days in 124; better than its warning in 92 to 94% on 4 of 4 splits; December miss 0.064 to 0.148 a day ahead, about the same 5 days ahead). Mammoth is close (80 to 86%) and better in December. Heavenly, Crystal, Jackson Hole and Palisades are not helped by snow. Mount Snow passes the splits but was worse than usual in December, so it stays off. Kirkwood's single lifts get the same test.

Kirkwood's lifts: The Wall (40 hold days), Sunrise (20), Cornice Express (19), Caples Crest (16) and The Reut (15) pass with one shared steepness, ceiling and snow strength, 93 to 99% better than usual, and better in December 1 to 5 days ahead. Snowkirk, Iron Horse, Solitude and TC Express have under 15.

Next, Mammoth lift by lift with snow: only lifts with 15+ hold days, against the usual rate for each lift, same bar. And one combined try for all mountains with snow: one shared strength of snow for the seven mountains where snow points the same way, only used if it beats each one's own fit.

Result: one shared strength of snow gives almost the same number everywhere (1.3, against 1.2 to 1.7 alone), but Mammoth stays at 76 to 83%, and Mount Snow and Jackson Hole still do worse than usual in December. Mammoth's Chair 14 and Chair 23 pass alone, but the page needs a chance for the whole mountain first, so Mammoth keeps its warning.

Last of the snow tests: Killington (38 hold days) and Big Sky (27, against its live curve), whole mountain and lifts, same bar. They are the only places with 15+ hold days and December records not yet tried with the site's own snow number.

Result: Killington's lift holds follow neither wind nor snow closely (its lifts beat the usual rate in 78 to 92%, and December said 11 of 33 seen). Snow makes Big Sky worse than its live curve. Neither changes.

One more idea: a boosted-tree model over all mountains together, given every daily input (gusts, spread, lows, rain, snow over 24 and 72 hours, the day before, and the mountain's own curve on left-out weeks) against that curve plus snow. It is a check on whether the simple curves miss something. Followed up only if it is better in 95% on 4 of 4 splits and in December.

Result: the trees were better in 52 to 85% of resamples (0.1034 to 0.1052, against 0.1048 to 0.1053), and about the same in December (0.106 to 0.109). Not followed up. The simple curves already hold nearly all these inputs can tell; more hold days will help more than a bigger model.

Weighted gust again (suggested by the terrain thread): `steady` built with the live GUSTS weights, over the models present, against equal weights, now at Palisades, Kirkwood, Snowbird, Park City and Big Sky with their live inputs, refitted both ways on the same left-out weeks. The weights change for all of them or none: switch only if the five together are better in 90% on 4 of 4 splits, none is clearly worse, and December is not worse.

Result: the weighted gust was better in only 11 to 37% of resamples over the five mountains together, clearly worse at Kirkwood (1 to 2%) and Big Sky (6 to 9%), and slightly worse in December. `steady` keeps equal weights.

December 28, afternoon. GitHub, Kaggle and the web hold no new past-winter lift records with holds. Two ski areas publish limits for forecast gusts: Monarch (skimonarch.com/wind-hold, February 2023) and Mt. Ashland (mtashland.com/wind-holds-delays). They are shown as the ski area's own words against the Weather Service's hourly gust and direction, with no percentage, because we have no records to test them. Sugarloaf (about 40 mph), Sugarbush (concern near 40 mph, 2013) and Bolton Valley (40+ mph, 2015) give only a general number and are left out.

## Liftie (checked Dec 28, 2026): left out
- 202 ski areas; 47 of those on our site matched no name in our two feeds (e.g. Mt. Bachelor, Winter Park, Eldora, Whitefish, Sun Valley).
- Live status only, no past records, so no test possible before a winter of collecting. The code can mark "hold", but in its own test pages for the 31 missing North American areas checked, only Camelback, Sugar Bowl and Sierra-at-Tahoe show one.
- Terms read: POWDR (Mt. Bachelor, Eldora), Alterra (Winter Park, Schweitzer), Sierra-at-Tahoe and Bridger Bowl forbid automated collection. Grand Targhee: personal, noncommercial use only. Sun Valley: no automated-access clause found by keyword search. Sugar Bowl's terms page returned 404. The rest not settled.
- liftie.info's robots.txt disallows Anthropic's crawlers. No lift status was collected.

## EM Snow's list of lift feeds (checked Dec 28, 2026)
- https://snow.0-21.co.uk/attribution is another site's note of what it reads. Most entries say the resort's terms are "silent" or "not checked"; the fnugg (Norway) and Zermatt permissions were given to that site, not to us. EM Snow's own data may not be copied without written permission.
- One clearly free feed: Dolomiti Superski through the Open Data Hub, https://tourism.api.opendatahub.com/v1/ODHActivityPoi?source=dss (1,509 lifts and slopes; the 200 read were all marked CC0; no key needed). `IsOpen` is true/false per lift, with `LastChange`.
- Limits: no past versions found in the API, no hold status and no wind reason in the 200 read. A wind closure would have to be inferred from a lift going closed on a windy day.
- Use: nothing to test now. Saving it every hour in daytime would build a record for a future test. Not started. Ask the project owner first.
