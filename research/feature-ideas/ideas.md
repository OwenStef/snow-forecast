# Features skiers wish for, ranked

> **A list from December 27, kept as it was.** Most of it has been built since: lift hold chances, Near me, the pass filter, last season beside this one, snow in words, and chain controls. The gust counts in item 1 ran six hours late; `../wind-test/results.md` has the corrected ones.

December 27, 2026. Code read at main `6229035`, live data fetched about 20:15 UTC.

**How far to trust this.** The evidence is a few dozen forum posts, app reviews and competitor pages, not a survey. Reddit could not be searched, and snowHeads and some AlpineZone and GitHub pages would not load. Order is a judgement from the evidence, the effort and the project's rules. Quotes were read through a page summarizer, so reopen the link before publishing one.

## Build

### 1. Mountain wind on ski area pages (site flow thread)
- **Wish:** knowing before the drive whether lifts will run. [A Maine family wrote up how they predict wind holds](https://www.maineskifamily.com/2011/12/anticipating-ski-lift-wind-holds.html) after a wasted two-hour drive, a [forum thread](https://forums.alpinezone.com/threads/wind-hold-whats-the-threshold.7031/) asks for the threshold, and an [app review](https://apps.apple.com/gb/app/snow-forecast/id418032026) complains of 20-25 km/h forecast when gusts reached 100.
- **Found on our site:** ski area pages use the model average gust. Touring spot pages already prefer the Weather Service gust (`dayAhead()`).
- **Test:** daytime gusts (6 AM to 6 PM) for the next 3 days. "Large gap" means the Weather Service says 55 mph or more and we say less; 55 is where our own text starts saying "lifts may close".

| Region | Place-days | Large gap |
|---|---|---|
| Tahoe | 48 | 17 |
| California | 27 | 4 |
| Northwest, Idaho, Utah, Colorado, Rockies, Southwest | 264 | 2 |

  Example: Palisades Tahoe, December 29: Weather Service 78 mph, ours 41.
- **Not known:** which is right. This is one forecast in one big storm. Compare with measured ridge wind before changing the best day pick.
- Hourly Weather Service wind is in `hours-REGION.json` (`nws.gust`, 5 days). Vermont's file has none, so check the East.
- Lifts differ. [Monarch](https://skimonarch.com/wind-hold/) publishes its own: 50+ mph from the W or SW possible holds, 60+ some lifts likely close, 70+ nearly all.

### 2. "Near me" for ski areas (site flow thread)
- **Wish:** sorting by distance is [praised in reviews of Snow Days](https://apps.apple.com/app/id6762333262).
- Backcountry has Near me; ski areas don't. `regions.json` has no positions for ski areas. Put them in a new file, because widgets read `regions.json`. Straight-line distance only, and location stays on the phone.

### 3. Sun and cloud by day (site flow thread)
- **Wish:** [Ski God](https://apps.apple.com/app/id6845568787) scores sun and alerts on clear days; [Snow Days](https://apps.apple.com/app/id6762333262) highlights bluebird days. This is what rivals offer, not a direct request.
- Hourly cloud is already saved (`nws.sky`, 5 days) but only touring spots show it.

### 4. "My pass" filter (own thread)
- **Wish:** whole products exist for it: [Ikon areas ranked by forecast snow](https://snowbyresort.com/ikon), [a map of pass areas](https://apps.apple.com/us/app/ski-planner/id6754906093).
- By name, our list has all 27 Epic areas I checked and at least 52 of 56 Ikon areas in the US and Canada. Epic's small Midwest and Pennsylvania hills were not checked.
- Take lists from the passes' own sites ([Ikon](https://www.ikonpass.com/en/opening-closing-dates)). The Indy and Epic lists I read are third-party. Names as text only, no logos, no blackout dates. Recheck every fall.
- Save the choice on the device only, so accounts don't change.

### 5. This season beside last year and normal (own thread)
- **Wish:** people go to other sites for it: ["For snow pack stats/graphs"](https://www.skitalk.com/threads/best-weather-apps-for-skiers.37232/post-1092447) they point to SNOTEL, and one uses OnTheSnow [for historical snowfall](https://www.newschoolers.com/threads/snow-report-app.920251/).
- **Test:** one SNOTEL request returned daily snow water since October 2025 with the average and median for each date: 2 stations, 57 KB, 0.7 seconds. Palisades Tahoe station, December 26: 12.2 in, median 14.4. On December 27 last year: 9.3 in.
- West and Alaska only. No forecast calls. Fits inside "Snow on the ground".

## Ask first: earlier marked "not approved"

### 6. What the snow will feel like
- **Wish:** ["whether the snow is wet or rain is coming"](https://www.geekwire.com/2026/seattle-skier-vibe-codes-pow-pow-a-new-snow-report-app-that-doesnt-sugarcoat-the-conditions/) (paraphrase). [OpenSnow sells Powder Quality](https://support.opensnow.com/feature-guides/powder-quality), and [turning data into how it skis](https://climberkyle.com/2021/12/03/weather-in-the-cascades-part-4/) is called hard.
- Light, medium or heavy can come from snow and water we already have. "Refreeze overnight" needs temperature and cloud. Test against measured density and overnight lows first. Never "it froze", as the project's rules say.

### 7. Road status
- **Wish:** [asked for by name](https://www.newschoolers.com/threads/been-playing-around-with-a-global-snow-map.943791/), and [chain control and getting stuck](https://www.skitalk.com/threads/do-you-head-out-when-it-will-actively-be-snowing.8169/) decide storm days. The handoff has the sources and the safety rules.

## Already covered
- Forecast that swings: What changed, storm odds, and the "How sure is this forecast?" row being built. A ski patroller's [review](https://apps.apple.com/us/app/opensnow/id780890907) backs that row.
- Rain line, all models side by side, measured against forecast, widgets, offline, free daily totals.

## Left out
- Webcams, paid services and resort snow reports: ruled out by the project.
- Named favorite lists: changes saved stars.
- Lift status, crowds, social media photos: no free, reliable source found.
- Separate units for each measure: one review asked. Too small for now.
