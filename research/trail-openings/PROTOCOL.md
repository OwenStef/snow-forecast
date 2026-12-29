# Which trails open after a storm? Rules, written before scoring

Written December 28, 2026 (Pacific time). Asked for by Caleb: run the snow pit model at ski areas, to see trail closures and openings coming after a storm. The base there is skied, so it isn't the backcountry pit.

## What is different at a ski area

- **Skied, bombed or groomed snow has few old weak layers left.** At Moonlight Basin a boot-packed plot had no propagating test for about 11 weeks, while the plot beside it had them all season ([Wieland and others, 2012](https://avalanche.org/wp-content/uploads/2018/08/12_ISSW_Wieland.pdf)). So on ground that is already open, what matters is the **new snow and how it sits on a hard surface**.
- **Ground that has not opened yet this winter is still a backcountry snowpack.** Of 17 deaths in 14 slides inside US ski areas from 2005 to 2023, the vast majority were on old, sugary layers, and many came within hours of a slope opening for the season ([ISSW 2023](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_O14.05.pdf)).
- So there are three snowpacks at a ski area: groomed, skied but not groomed, and not opened yet. The Snowpack tab only knows the third.
- **An opening is a decision, not a snow property.** Patrol work, wind on the lift that serves the trail, visibility, staffing, races and thin cover all count. The model can only learn the usual pattern. The output is a planning number, never a sign that a slope is safe, and never a reason to go past a closure.

## Records

[ski-run-scraper](https://github.com/jacobschulman/ski-run-scraper): one file a day for each ski area with every trail as open or closed, November 2025 to May 2026 and from December 8, 2026. It states no license, so nothing from it is copied into this repo; only scores and fitted numbers are. The file holds the last check of the day, which is late evening at some areas and before noon at others. "Open" therefore means open at that check.

## Question 1: trails already in play

- **Trail-day:** a trail rated black or harder, December 15 to April 5, that was open on 5 or more of the 14 recorded days before. (Easier trails are reported beside it, not tuned on.)
- **Storm window:** a day with 6 inches (15 cm) or more in the 72 hours before 7 AM, by the snow model's own weather.
- **Outcome:** open or not in that day's file.
- **Areas:** western US and Canada with 80 or more recorded days. An area is left out if its records do not move with storms at all: 90% or more of trails in play shown open on its days with the most snow. Those are listed.

## What competes

1. **Usual rate:** each area's own rate on storm-window days.
2. **Simple weather:** new snow over the last 24, 24 to 48 and 48 to 72 hours, strongest and average wind, each area at its own level, and double black apart from black.
3. **Simple weather plus the backcountry pit:** the Snowpack tab's model as it is, on a north 35 degree slope: weakest layer's strength against the weight above it.
4. **Simple weather plus the skied base:** the same model, but the storm falls on a hard, bonded base that is laid down just before the storm. Its new snow gives strength against weight, density and depth above the hard base.
5. The same as 4 from a few lines of arithmetic (new snow that settles and gains strength under its own weight, after Conway and Wilbour, 1999), which a phone could do without the full model.

## Bar

- Whole weeks are left out in turn, at all areas together, because one storm hits many areas. Score: average squared miss (Brier) over trail-days, each area-day counted once.
- A step is kept only if it beats the one before it in 90% or more of resampled weeks **and** is no worse in December 2026, which nothing is chosen on.
- To go on the site, the winner must also beat the usual rate at that area on its own, with weather as it was forecast a day ahead, and its percentages must come true within about 10 points.

## Question 2: ground that has not opened yet this winter

First openings come once a winter per trail. Look only: at what modeled depth did each trail first open, and is that steadier than the date?

# Round 2, written after round 1 failed

Round 1 (results/round1.txt): simple weather beat the usual rate in 89% of resampled weeks, just under the bar, and both snowpacks made it worse. Looking at the days showed why the question was badly put. Winter 2025-26 was thin in the Rockies and Utah, so many trails "in play" were shut for lack of snow and a storm *opened* them. Closing for thin cover and closing for a storm were mixed together. Areas with fewer than 80 days were also dropped for no good reason.

So the question is now storm by storm:

- **Storm:** as the snow model has it: starts at 7 AM on a day when 5 mm or more of water falls as snow in 24 hours after a day with less. Followed for 7 days, or until the next one starts. Only storms that bring 15 cm (6 inches) or more in their first 4 days.
- **Trails followed:** black or harder, and open on 2 or more of the 3 recorded days before the storm. Shut for thin cover or for the season is then mostly gone.
- **Outcome:** open or not, each day of the storm and after it.
- **Areas:** 50 or more recorded winter days and 5 or more such storms' days. An area is left out only if less than 3% of its trail-days in these storms are closed, because then its file does not follow storms.
- Same rivals, same left-out weeks, same bar. New: rival 5, the few lines of arithmetic, which round 1 did not get to. Weights are held closer to zero (ridge 1, areas 2), set now and not tuned.
- December 2026 was already seen once in round 1, so it is a weaker check from here on.

# Round 3, written after round 2 and before joining any of these records to weather

Round 2 (results/round2.txt): 131 storms at 22 areas. Every rival beat the usual rate in only 81 to 87% of resampled weeks, and the skied base added nothing to snow and wind. But one number from the skied base (strength against weight in the new snow) did as well alone, with wind, as all four snow totals (0.0397 to 0.0399). One winter holds too few big storms to settle it: only 20 brought over 100 cm in 4 days.

So the same rivals are run on **lifts that serve steep, patrolled ground** in older winters, as a stand-in for that ground:

- **Palisades Tahoe**, 2021-22 to 2023-24, the winters whose posts name the lifts on most days ([tahoe-lift-rulebook](https://github.com/evmonaha880/tahoe-lift-rulebook)). KT-22, Headwall, Siberia, Granite Chief, Silverado, Olympic Lady, Emigrant, Summit, Sherwood, Lakeview, Scott, Alpine Bowl. A lift-day counts when the lift was due to run or was held. Outcome: held or closed at any time that day, for any stated reason but mechanical.
- **Whistler Blackcomb**, 2017-18 to 2020-21 ([wb_lift_openings](https://github.com/wjmatthews/wb_lift_openings)). Peak, Harmony, Symphony, 7th Heaven, Glacier, Crystal and Showcase, whichever are recorded. Outcome: never opened that day. Counted from each lift's first opening day of the winter to March 31.
- Same storms, days and rivals. Each lift has its own level. Weeks are left out one at a time.
- **The skied base is called useful** if "skied stability + wind" is at least as good as "snow only" everywhere and "simple + skied base" or "skied stability + wind" beats "simple" in 90% on the three record sets put together. **A chance of closing is worth showing** if the best rival beats the usual rate in 90% on the three together, and on the trail records with the weights fitted on all three.

Added before joining: the Whistler record also logs three gates and bowls that are ground and not lifts: Spanky's Ladder, Flute Bowl and Blackcomb Glacier. They are the closest thing to Caleb's question in any older record, so they are included.

# Round 4, written after round 3 and before scoring

Round 3 (results/round3.txt), 224 storms: with old winters added, snow and wind together clearly beat the usual rate, and wind and snow both count. The skied base adds a little (better than simple weather in 92% of resampled weeks, average miss 1.6% lower), so by the rule it is useful, but only just. The gain is all at Palisades and Whistler. On the 22 areas with one winter of trail records nothing beats the usual rate, so **no number for those areas**.

Is it good enough to show at Palisades and Whistler? Each gets its own weights from its old winters.

1. **Wind only** joins as a rival, because the site already shows a lift chance from wind at both. New snow must beat it in 90%.
2. **A fresh winter:** the weights from the old winters, unchanged, on trail records since November 2025. Whistler: Spanky's Ladder, Blackcomb Glacier, and the bowls off Peak (Whistler Bowl, West Cirque, The Cirque, The Couloir). Palisades: steep trails by peak, each with the lift of that peak (KT, Granite, Emigrant, Summit, Sherwood, Scott/Lakeview, and Palisades Peak with Headwall and Siberia). Trails open just before the storm only. The level may differ, because a trail is not a lift, so the ranking is judged: area under the curve, day by day, 0.65 or more, and above wind only.
3. **A day ahead:** the same with the last 24 hours and the coming day taken from forecasts made a day before (average of ECMWF, GFS, ICON and GEM). It must keep most of the skill.

Shown on the site only if all three hold.
