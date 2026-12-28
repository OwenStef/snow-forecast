# Data sources that could be added

Gathered December 26 to 27, 2026. **Not rechecked for this file. Make one small request before building on any of them,** and read the terms again: these are plain readings, not legal advice. What the site already uses is in the [main README](../README.md).

## Measured snow outside the lower 48

"Used in a test" means our own scripts read it (`early-tests.md`).

| Place | Address | License | Watch out for |
|---|---|---|---|
| France | `https://meteofrance.s3.sbg.io.cloud.ovh.net/data/OBS/NIVOSE/nivo_2026.csv.gz` (one file a year) | Licence Ouverte 2.0 | Used in a test. `ssfrai` is new snow in **meters**, one morning reading. 0 is none, empty is not measured |
| Catalonia | `https://analisi.transparenciacatalunya.cat/resource/7bvh-jvq2.json`, variable 1602 | Reuse with source and date | Used in a test. 24-hour new snow in cm, midnight to midnight UTC. Sensors lose snow to wind and settling |
| Switzerland | `https://measurement-api.slf.ch/public/api/imis/measurements` and `/study-plot/measurements` | CC BY 4.0, credit SLF | Used in a test. Last 7 days only. `daily-snow` is modeled. Null is unknown, not zero. Browsers can't read it directly |
| Austria | `https://dataset.api.hub.geosphere.at/v1/station/current/tawes-v1-10min?parameters=SCHNEE&station_ids=...` | CC BY 4.0 | Used in a test. Depth in cm. 240 requests an hour. Many valley stations |
| Trentino, South Tyrol, Tyrol | `https://static.avalanche.report/weather_stations/{date}_{HH}-00_stations.geojson` | CC BY 4.0, only the warning services' own stations | `N24` is new snow worked out from depth. Only one day was opened |
| Lombardy | `https://www.dati.lombardia.it/resource/i95f-5avh.json` (always filter by sensor and date) | CC0 | Depth every 10 minutes. -9999 and -999 are missing. UTC+1 all year |
| South Tyrol | `https://geoservices.buergernetz.bz.it/services/meteo/v1/timeseries`, sensor `HS` | CC0 | Depth in cm, newest first |
| Japan | `https://www.data.jma.go.jp/stats/data/mdrr/snc_rct/alltable/sndall00_rct.csv` and `snc00_rct.csv` | Public Data License 1.0, credit the agency | Used in a test. cp932 text; read columns by position. Keep quality 8 and 5. Posts about 50 minutes past the hour. Valley stations |
| Sweden | `https://opendata-download-metobs.smhi.se/api`, parameter 8 | CC BY 4.0 | Depth in meters. Highest station 866 m |
| Finland | `https://opendata.fmi.fi/wfs`, stored query `fmi::observations::weather::daily::simple` | CC BY 4.0 | Depth. No mountain stations found |
| Norway | https://frost.met.no | NLOD and CC BY 4.0 | Needs a free client ID. Not tried |
| Alberta | none confirmed | | `https://api.weather.gc.ca/collections/climate-daily` is the first to try |

- New snow worked out from depth reads low, because snow settles. Use the same clock time each day.
- NOAA's Global Hourly snow depth stopped in August 2025. Use GHCNh.
- Nothing open and live was found for New Zealand or Australia.

## Avalanche ratings in Europe

- **Files:** `https://static.avalanche.report/eaws_bulletins/{YYYY-MM-DD}/{YYYY-MM-DD}-{SERVICE}.json`. The folder date is the day the bulletin is valid. Switzerland's file is almost 5 MB, so read it on the server only.
- **The combined files have no license of their own.** Each service's terms decide.
- **Region outlines:** https://gitlab.com/eaws/eaws-regions (CC0). Keep only shapes whose `start_date` and `end_date` fit the day, or French regions appear twice.

| Terms, as read | Services not on the site yet |
|---|---|
| Allowed with credit | Lower Austria, Upper Austria, Carinthia, Aran (when its bulletin is in the files), Friuli, Marche |
| Allowed with conditions | Czechia (CC BY-SA 4.0), Catalonia, Spain's weather agency and Slovenia (name the source), Ukraine (link required) |
| Need permission | Aragón, Finland, Romania, Poland's Tatra service |
| Terms don't say | Andorra, Vorarlberg, Scotland, Iceland, Slovakia, Sweden, Poland's GOPR |

Today's ski areas need only Aran, Aragón, Andorra, Vorarlberg and Sweden from this list. Check with the project owner before writing to any of them.

## Avalanche and field data in North America

| Source | Verdict |
|---|---|
| [avalanche.org map layer](https://github.com/NationalAvalancheCenter/Avalanche.org-Public-API-Docs) | Used. Documented |
| avalanche.org ratings by elevation, problems and next day | Used, but not in its public documentation. `DETAIL` in `public/avalanche.js` turns them off |
| NWAC stations and text | Written consent needed |
| CAIC website and stations | Terms bar robots and copying |
| Avalanche Canada | Written consent needed. Links only |
| SnowPilot pits, SnowObs, field observations | No terms for reuse found |
| Synoptic and MesoWest | Free access looked limited to research |
| Senator Beck study plot, Colorado | No redistribution |
| Weather Service avalanche warnings, `https://api.weather.gov/alerts/active?event=Avalanche%20Warning` | Free to use |

The map layer's zone `id` can change when a center edits a zone, so don't store it for long.

## Road status

California is on the site. The others are not.

| State | Address | Key | Notes |
|---|---|---|---|
| Washington | `https://data.wsdot.wa.gov/arcgis/rest/services/TravelInformation/TravelInfoMtPassReports/FeatureServer/0` | No | 16 passes. Low use only: fetch once on our side. Its time field was empty |
| Montana | `https://mt.cdn.iteris-atis.com/geojson/icons/metadata/icons.events.geojson` and `https://mt.cdn.iteris-atis.com/kml/mdt_conditions.kml` | No | Wording must stay unchanged. Missed the winter closure of US 212 |
| New Mexico | `https://nmroads.com/nmroads.json` | No | CC0. Problem roads only |
| [Colorado](https://manage-api.cotrip.org/), [Utah](https://udottraffic.utah.gov/developers/doc), [Idaho](https://511.idaho.gov/developers/doc), [Oregon](https://www.tripcheck.com/Pages/API), [Alaska](https://511.alaska.gov/developers/doc), [Arizona](https://az511.com/developers/doc) | | Yes | Terms mostly not found |
| [National parks](https://www.nps.gov/subjects/developer/get-started.htm) | | Yes, free | Closures and alerts |
| [Nevada](https://www.nvroads.com), [Wyoming](https://www.wyoroad.info/highway/conditions/RoadClosures.Html) | | | Link only |

British Columbia and Alberta were not checked. Never show "open" because no closure is listed. Show the state's own words and time.

## Map backgrounds outside the US

[OpenFreeMap](https://openfreemap.org) with MapLibre is free with no key. It is a heavier library and no contours were seen. Left out: Stadia, MapTiler and Thunderforest (non-commercial or hobby terms), Mapbox (can start to cost money), OpenStreetMap's own tiles (no saved copies).
