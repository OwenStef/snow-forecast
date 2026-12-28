# Are big, wet storms forecast too deep? Rules fixed before any correction was scored

Written December 27, 2026. Only the tuning data had been looked at: winter 2024-25, where the site's inches of snow per inch of water stays
near 12 however much falls, while measured new snow drops to 8 to 11 (West) and 5 to 7 (rest of the US) on days with 1 in of water or more.

**Data.** New snow in inches and water read by the same observer (NOAA daily records). Two areas: West, and the rest of the US.
Fit: winter 2024-25 (first hours of each run). Check 1: winter 2025-26 (same kind). Check 2: as-issued forecasts for days 1 to 4,
November 23 to late December 2026.

**Settling.** Most observers measure once a day, after the snow has settled. Weather Service offices add up readings taken through the day,
so they lose less. The gap between the two at the same water and temperature is counted as settling. What remains is the true overestimate.

**Candidates.** Each model's snow, hour by hour, is multiplied by 1 / (1 + c x W), where W is its snow water in the past 24 hours.
1. As written. 2. Only the part of W above 0.5 in counts. 3. Number 1 with one factor on all snow.
Fitted by average miss in inches. Per area, the lowest tuning miss is used among those that also pass rule 2 on tuning data.

**Pass, per area: all of these, in both checks**
1. Average miss in new snow at least 1% lower, with the 90% range from resampling days below zero.
2. On days with 6 in or more measured, the miss is not higher. On days with 6 in or more measured or forecast, the total is no further from measured.
3. In the West, neither of those gets worse at stations above 6,500 ft, which are the closest to ski areas.
4. It is not only settling: the miss is not higher at Weather Service offices.
Fewer than 10 days with 6 in at 3 or more places in a check means "can't tell".
A cut always lowers the average miss a little, because big misses are rare, so rule 2 matters most.
