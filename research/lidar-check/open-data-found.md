# Open snow data found so far (Dec 28, 2026)

Source: NASA's catalog search (cmr.earthdata.nasa.gov) and the pages named. "Checked" means I read the catalog's own terms field or opened files. "Not checked" means only the catalog title was read.

## Access
- Data files on data.nsidc.earthdatacloud.nasa.gov need a free NASA Earthdata login and its token. Tokens last 60 days.
- Catalog search, file lists and metadata need no login: https://cmr.earthdata.nasa.gov/search/granules.umm_json?short_name=NAME&page_size=500
- Terms, checked for the sets marked T: "freely, openly, and fully available to use without restrictions, provided that you cite the data".

## Useful
| Set | What | Dates | State |
|---|---|---|---|
| SNEX_MCS_Lidar (T) | Mores Creek Summit, Idaho, lidar snow depth, ground, plants, 0.5 m | 17 flights, Feb 2022 to May 2025 | in use |
| NIVAL_MCS_Lidar (T) | the same place | 12 flights, Dec 2025 to Apr 2026 | in use |
| ASO_50M_SD (T) | Airborne Snow Observatory depth, 50 m, 22 basins, mostly CA, some CO, WA | 146 maps, 2013 to 2019 | some in use |
| SNEX20_QSI_SD_3m (T; 0.5 m also exists) | lidar depth in CO, ID, UT | 9 maps, Feb 2020, Mar 2021 | some in use |
| SNEX20_TS_SP v2 (T) | 454 snow pits, layers, density, temperature; CA CO ID NM UT | Oct 2019 to May 2020 | used as a fresh test, see `../pit-model/` |
| SNEX21_TS_SP v1 (T) | 247 snow pits; CO ID MT UT | Nov 2020 to May 2021 | used as a fresh test, see `../pit-model/` |
| WUS_UCLA_SR (T) | daily snow water, depth and cover, about 500 m, whole western US; a model corrected by satellites | Oct 1984 to Sep 2021 | not used |
| SNEX_HRSI_SD_DEM_CO (T) | Colorado 3 m depth from satellite image pairs, Grand Mesa and Banded Peak | 2016 to 2022 | not used |
| VJ110A1F, VJ210A1F | daily gap-filled snow cover, 375 m, VIIRS | 2018 or 2023 to now | not checked |
| VJ1SCGDRF_NRT | near real-time snow cover, grain size and dust on snow, 500 m | Sep 2026 to now | not checked |

## Perhaps, not checked
SNEX23_Lidar (0.5 m depth, 2022 to 2023), SNEX23_MAR23_SP and SNEX23_APR_SP (2023 pits), SNEX17 and SNEX20 SnowMicroPen hardness profiles (Grand Mesa, Senator Beck, Boise basin), ATL08 (ICESat-2 ground heights), Snow_Depth_Data_Images_1656 (Wrangell St Elias, Alaska, 2016 to 2018), SnoModAk (northern Alaska model, 2009 to 2023).

## Judged of little use here
MERRA-2 and JRA (too coarse), SMAP, sea ice sets, SnowEx radar and radiometer sets.

## Boise State
- Viewer: https://tvanderweide.github.io/airborne-lidar/ . No license stated for its maps or code.
- Winter 2026-27 flights are online, but no terms are stated. NOT used. Ask Boise State first.
- The viewer also links CryoGARS weather stations with snow depth: https://www.cryogars.com/weather-station-data/cryogars-weather . Terms not checked.
- I have not looked for other lidar viewers.

## Other open sources this check uses
Mapterhorn ground heights (tiles.mapterhorn.com) and ESA WorldCover 2021 10 m land cover (public bucket esa-worldcover). I did not check their terms here.
