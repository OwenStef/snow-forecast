# Finer terrain: how it is tested (written before any score was read, 2026-12-28)

**Question.** Does a finer elevation source give a slope and aspect closer to what people wrote down at real snow pits?

**Pits.** SnowPilot pits (public research collection) with written slope of 10 to 50 degrees, aspect, elevation and coordinates to 4 or more decimals. Only place, slope, aspect and elevation are read, nothing about the snow. Written coordinates can be wrong, so a pit counts only when its written elevation is within 40 m of the average of the three sources. At most one pit per 100 m cell.

**Sources.** (A) today's `ground()`: 90 m grid across 180 m. (B) AWS Terrarium tiles, zoom 14 (256 px), a plane fitted over 80 m. (C) Mapterhorn, the finest zoom up to 14, a plane fitted over a square of W m.

**Choosing.** W from 10, 20, 30, 50, 80 and 120 m, separately for slope and aspect, on pits with an odd id. **Scoring once** on pits with an even id: median and mean miss of slope, bias, share of pits written as 30 degrees or more that the source also calls 30 or more; median miss of aspect and share within 22.5 and 45 degrees. 95% ranges from resampling 1 km blocks. Reported apart where the source has lidar (zoom 14 exists) and where it does not.

People measure slope with a small inclinometer over a few metres to tens of metres, and round aspect to 45 degrees, so no source can reach zero.
