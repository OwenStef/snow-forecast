# Maps for ski areas

December 29, 2026. Caleb asked for more detailed maps on the ski area side, with the Tahoe map as the example. Until then only Tahoe had a region map, a drawing of the lake with labels.

## What was built

- A terrain map for all 25 ski regions (`public/region-map.js`, `public/ground/`).
- A trail map for 308 ski areas (`public/trail-map.mjs`, `public/runs/`), on their pages and as the Runs layer of the big map.

How they work and how to update them is in the main README, under "Region maps and trail maps".

## Sources tried

| Source | Outcome |
|---|---|
| [OpenSkiMap](https://openskimap.org) files (`runs.geojson` 874 MB, `lifts.geojson` 129 MB, `ski_areas.geojson` 21 MB, at tiles.openskimap.org/geojson) | **Used.** OpenStreetMap data under the ODbL, built daily. Has heights, ratings by country and grooming |
| [Mapterhorn](https://mapterhorn.com) heights | **Used** for both kinds of map |
| [OpenFreeMap](https://openfreemap.org) vector tiles | **Used** once, when the ground files are made, for water, roads, borders and towns |
| OpenSnowMap tiles | Not used. They needed permission, and a picture can't be tapped or colored by our numbers |
| USGS Topo as the background | Not used here. It has no dark version, covers only the US, and its colors hide the runs |
| Overpass (overpass-api.de, kumi.systems) | Did not answer from the cloud workspace |

## How ski areas were matched

The nearest of OpenSkiMap's ski areas within 9 km, with a shared name, a place inside its outline and many runs counting in its favor. The list of picks was read through once, and 22 were set in `PARTS` in `trails.mjs`. Joint tickets such as Dolomiti Superski are never picked. Palisades Tahoe covers both of its sides, and Alpine Meadows has its own map too.

- Royal Gorge (cross-country) and Truckee (a town) have no runs. Dartmouth Skiway was not found in OpenSkiMap's list of ski areas within 9 km.
- Of the lifts with a chance of a hold, 7 had other names there. They are in `SAME` in `trail-map.mjs`.

## Tried and changed

- **Aspect of a run** (`way`) is the direction from its highest point to its lowest, so a run that turns gets one side only. It is said as "drops mostly to the". For real aspect, read the terrain along the line.
- **All big roads on every region map:** in Japan, the Midwest, the Mid-Atlantic and Quebec and Ontario they covered the map, so those show motorways only.
- **A dark mountain at night:** black runs could not be seen on it, so in dark mode the trail map stays mid-gray.
- **Leaflet's `redraw()`** asks for tiles between two zooms (such as 12.25) when `zoomSnap` is under 1. The layer is taken off and put back in its place.
- **Pictures at zoom 14 and up** look a little soft on a phone, because one height covers 2 to 3 of its pixels. The finer tiles would be 4 times the download.

## Not checked

- On a real iPhone or in Safari. Only in Chromium at iPhone size.
- How complete the runs are at each ski area. Volunteers draw them.
- New snow by height has not been scored between our three heights.

## Ideas left

- Snow stations as dots on the trail map, with their readings.
- Which runs are open, if the trail openings work finds records.
