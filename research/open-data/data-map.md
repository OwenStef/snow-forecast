# Where to get snow and weather data

December 28, 2026. New finds only. What the site already uses is in [the overview](../README.md) and [data-sources.md](../data-sources.md), and NASA's sets are in [open-data-found.md](../lidar-check/open-data-found.md).

The project's rules: a free token or account is fine, nothing paid, and nothing whose terms forbid it. SnowPilot's newer pits and this winter's Boise State flights stay out.

**Who checked:** **T** = the terms were read directly (through a page-reading tool that returns extracts, so reread the page before relying on exact wording). **H** = read only by a quicker automated pass, so check again. Nothing was downloaded and no data file was opened, so counts and contents come from the pages.

## Use these first

| # | Source | What it adds | Access | Terms line | Check |
|---|---|---|---|---|---|
| 1 | [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/disclaimer.php) | Hourly wind from US networks (RAWS, airports, others). Which ridge stations it has near our ski areas is not checked | Open | "in the public domain and may be used freely by anyone for any lawful purpose" | T |
| 2 | [NOAA GHCNh](https://registry.opendata.aws/noaa-ghcnh/) | Hourly station wind and snow depth, worldwide | Open | CC0, "There are no restrictions on the use of the data" | T |
| 3 | [Environment Canada](https://eccc-msc.github.io/open-data/licence/readme_en) | Canadian station weather and wind | Open | "worldwide, royalty-free, perpetual, non-exclusive licence to use" | T |
| 4 | [MeteoSwiss](https://opendatadocs.meteoswiss.ch/general/terms-of-use), [MET Norway](https://www.met.no/en/free-meteorological-data/Licensing-and-crediting), [DWD](https://opendata.dwd.de/climate_environment/CDC/Terms_of_use.pdf), [GeoSphere TAWES](https://data.hub.geosphere.at/en/dataset/tawes-v1-10min) | Mountain wind in the Alps and Norway. Norway's Frost needs a free client ID | Open or free ID | CC BY 4.0 (MET Norway also NLOD) | DWD T, rest H |
| 5 | [CanSWE](https://zenodo.org/records/14901399) | Measured snow water, with depth when recorded, 2,945 Canadian places, 1928 to 2024 | Open | "Open Government Licence - Canada" | T |
| 6 | [NorSWE](https://essd.copernicus.org/articles/17/3619/2025/), data at doi.org/10.5281/zenodo.15263370 | 10,000+ places across the Northern Hemisphere, 1979 to 2021 | Open | Each provider's own licence. Hydro-Québec's part is CC BY-NC-SA | T |
| 7 | [BC automated snow stations](https://open.canada.ca/data/en/dataset/3a34bdd1-61b2-4687-8b55-c5db5e13ff50) and [manual surveys](https://ouvert.canada.ca/data/dataset/705df46f-e9d6-4124-bc4a-66f54c07b228) | Depth and snow water, this season and archive. No wind | Open | "Open Government Licence - British Columbia" | stations T, surveys H |
| 8 | [Swiss profiles with stability tests](https://envidat.ch/dataset/f109f639-c6c8-46d6-82fd-6a5dbc2bb114) | 742 pits with Rutschblock tests, 2001 to 2019. Aspects not stated | Open. Download by hand (our earlier check found robots.txt blocks these pages) | "ODbL with Database Contents License (DbCL)" | T |
| 9 | [NIED Nagaoka, Japan](https://nied-repo.bosai.go.jp/records/7380) | Pits about every 10 days, with grain type and hardness, plus daily snow. One low, flat site. Yearly reports | Open to read | Licence field is blank, so ask before reuse | T |
| 10 | [USGS benchmark glaciers](https://www.sciencebase.gov/catalog/item/5b11e23be4b092d9651bb4b1) | Alaska glacier snow pits and probed depths, 1981 to 2019. Density; layers not confirmed | Open | "Creative Commons Zero v1.0 (CC0-1.0)" | T |

## Snow depth on slopes

| Source | What it holds | Verdict and terms line | Check |
|---|---|---|---|
| [Davos depth maps](https://www.envidat.ch/dataset/a41c5b83-a803-4527-b6f9-4d365ef84228) | Satellite, airplane and drone maps, 0.11 to 2 m | Licence is "WSL Data Policy". I could not find its text, so ask WSL | T |
| [SLF Brämabüel](https://envidat.ch/dataset/0b960b89-14e7-4113-beef-03dfe0eb48d6) | Hourly lidar of one slope, winter 2023-24 | Use: "Creative Commons Attribution Share-Alike (CC-BY-SA)" | H |
| [Izas, Spanish Pyrenees](https://zenodo.org/records/848277) | 23 laser scans of 55 ha, 2011 to 2017, plus a weather station with wind | No licence stated, so ask | T |
| [Boise State Grand Mesa](https://scholarworks.boisestate.edu/bcal_data/6) | 1 m lidar depth, February 2020, Colorado | "free to share, copy, distribute and use the dataset", with credit. Older set, not this winter's | H |
| [C-SNOW](https://ees.kuleuven.be/project/c-snow) | Satellite radar depth, 1 km, 500 m in the Alps | Unclear. The page's access rules could not be read, so I stopped | H |
| [Airborne Snow Observatories](https://www.airbornesnowobservatories.com/data-use-policy/) after 2019 | The best US depth maps | **Don't use without written permission:** "You also may not incorporate the data into any goods or services without our express written permission." Also non-commercial only | T |

## Wind and lift closures

- **[Synoptic (MesoWest)](https://synopticdata.com/tcs):** the richest ridge wind. A free account exists, but "all usage of Public Data Content is limited to internal purposes unless prior written consent is received." Their [open access page](https://synopticdata.com/open-access) also asks for a .edu email (H). Not usable for the site without their yes.
- **[Mount Washington Observatory](https://mountwashington.org/all-about-data/):** summit wind back to 1932. Detailed data is by request (H).
- **Lift closures:** no new open archive turned up. The four in [outside-projects.md](../outside-projects.md) are still the lead, and none states a licence.

## Snow pits, smaller or narrower

| Source | Note | Terms | Check |
|---|---|---|---|
| [Swiss instability observations](https://opendata.swiss/en/dataset/field-observations-of-snow-instabilities) | 589 Davos pits with tests, 2001 to 2019. Probably overlaps the 742 | No licence on the page | T |
| [NCAR SOS, Colorado](https://data.ucar.edu/dataset/snow-pit-data) | One site, winter 2023, a pit every 1 to 2 days, grain type and hardness | "Access Constraints \| none" | H |
| [Hansbreen, Svalbard](https://doi.org/10.1594/PANGAEA.942279) | 79 glacier pits, 1989 to 2021 | Article says CC BY 4.0. Data page not opened | H |
| [CUES, Mammoth](https://snow.ucsb.edu/?p=1298) | Weather with wind, depth, a 2023 pit report | Citation asked, no licence seen | T |
| [Niwot Ridge, Colorado](https://nwt.lternet.edu/data-catalog) | Long-term site data. Pit sets not located yet | Asks users to contact the investigator and cite | T |
| [Avalanche Canada](https://avalanche.ca/data-sharing-policy) | Observations and station data "coming soon". Research data by request | Ask: research@avalanche.ca | T |

## Grids, for places without stations (all H)

| Source | What | Terms |
|---|---|---|
| [ERA5-Land](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land) | Worldwide weather, 9 km, from 1950. Free account | "CC-BY licence" |
| [CERRA-Land](https://cds.climate.copernicus.eu/datasets/reanalysis-cerra-land) | Europe, 5.5 km, snow depth, density and layer temperature | "CC-BY licence" |
| [CONUS404](https://www.usgs.gov/data/conus404-four-kilometer-long-term-regional-hydroclimate-reanalysis-over-conterminous-united) | Lower 48, 4 km, 1980 to 2024 | CC0 |
| [ESA CCI snow cover](https://ewds.climate.copernicus.eu/licences/ESA-CCI-snow-cover-extent) | Daily snow cover, 1982 on | "may be used by any user for any purpose" |

## Not allowed or needs a yes

- **CAIC:** "Use of computerized \"robots\" or \"data mining\"... is prohibited" ([terms](https://avalanche.state.co.us/terms-use), T).
- **NIWA snow stations, New Zealand:** full data by [contacting them](https://niwa.co.nz/freshwater/snow-and-ice-network) (T).
- **Snowy Hydro, Australia:** "All rights reserved" (H).
- **USGS snowpack measurements release** ([item](https://www.sciencebase.gov/catalog/item/6385108ad34ed907bf7797fb)): looks useful from its title, but the page blocks automated readers. Worth opening by hand.

## Second round

Terms marked "read" were read by a helper. "Not read" means only a search result was seen, so contents are guesses from the title and nothing is cleared for use.

### Terms read by a helper

| Source | What it adds | Access and terms |
|---|---|---|
| [BC CZO snow pits, Gordon Gulch, Colorado](https://www.hydroshare.org/resource/e876ee4739b34f3c840c2588942f0381/) | Pits with stratigraphy, 2008 to 2017. Aspect not stated on the page | Open. "Creative Commons Attribution CC BY" |
| [Mount Hotham daily snow depth, Australia](https://discover.data.vic.gov.au/dataset/victorian-alpine-resorts-daily-snow-depth-records-mount-hotham) | Depth and 24-hour snow from 1993. Sister sets for other resorts likely | Open. CC BY 4.0 |
| [Korea mountain weather API](https://www.data.go.kr/data/15084696/openapi.do) | Live mountain wind, temperature, precipitation. No snow | Free key. "이용허락범위 제한 없음" (no limit on use) |
| [IMGW, Poland](https://danepubliczne.imgw.pl/) | Station archive and API. Mountain wind series not confirmed | Open with source credit. Commercial use may need a contract |
| [ICIMOD Langtang station, Nepal](https://rds.icimod.org/metadata/dcab6bc7-9dd0-4686-86ce-70664c8589ab) | Valley weather | CC BY 4.0 |
| [NIWA DataHub, New Zealand](https://niwa.co.nz/about-niwa/datahub-non-commercial-use-licence) | Free account | Non-commercial only, no passing data on |
| [Hokkaido University pit reports](https://eprints.lib.hokudai.ac.jp/repo/huscap/all/18812/) | Decades of lowland Sapporo pits, as PDFs | "open access", no licence, all rights reserved |

### Checked again later that day (all T)

**Cleared to use**

| Source | What it adds | Terms line |
|---|---|---|
| [Betasso snow pits, Colorado](https://www.hydroshare.org/resource/01279eb2507e43b9a71d7c877958cf65/) | 2011 to 2014, with layers, grain shape, size and hardness. Aspect not stated | "Creative Commons Attribution CC BY" |
| [Sandia pits, New Mexico](https://www.hydroshare.org/resource/67fff3595edb4e1db6392fe2e4f8aefd/) | Two pits sites, winter 2019-20, east slope of 18 degrees. The page showed no files | CC BY |
| [Lac Blanc and Lautaret depth maps](https://zenodo.org/records/3628203) | Laser-scanner depth at 1 m, ten dates, 2014-15 and 2017-18 | "Creative Commons Attribution 4.0 International" |
| [Franklin Basin, Utah](https://www.hydroshare.org/resource/34ce22e4df10463cb053bb63d19d6672/) | Snow-on lidar surfaces, spring 2021. Surfaces, so depth needs a bare-ground map | CC BY |
| [Hakai, coastal BC](https://catalogue.hakai.org/dataset/ca-cioos_33a367c1-2706-4301-af99-4455fbe189a0) | Airborne, satellite and drone snow surveys, 2023. Data through an access request form | "Creative Commons Attribution 4.0" |
| [East Kazakhstan survey](https://www.mdpi.com/2306-5729/11/2/40), data at zenodo.org/records/18242602 | 111 sites with depth, slope and aspect, one week in 2025 | "CC-BY 4.0" |
| [Everest weather stations](https://essd.copernicus.org/articles/18/7253/2026/), data at doi.org/10.5281/zenodo.18849098 | Hourly wind, 3,810 to 8,810 m | Article is CC BY 4.0. Check the data page's own licence |
| [WSDOT](https://wsdot.wa.gov/about/policies/use-travel-information) | Washington pass weather stations | Reuse for information, credit "Data provided by WSDOT". Its traveler API policy also applies, not read |

**Needs a yes, a key or one more look**

- **[Senator Beck, Colorado](https://snowstudies.org/archival-data/):** snow pit profiles as PDFs, 2007 to 2025, and four weather stations. There is a Data Use Policy whose text I could not get. The earlier notes say no redistribution.
- **[Altay, China](https://essd.copernicus.org/preprints/essd-2022-68/essd-2022-68-ATC2.pdf):** daily pits with grain size and layers, free registration, no licence stated.
- **[Meteocat](https://www.meteo.cat/wpweb/avis-legal/):** free information may be reused if unaltered, credited and dated.
- **[PCIC, British Columbia](https://www.uvic.ca/pcic/data-analysis-tools/data-portal/station-data/index.php):** station downloads, but each provider's terms apply.
- **[CEAZA, Chile](https://nieve.ceaza.cl/?pag=home):** modeled snow water, 500 m, from 2000. Asks for citation, no licence.
- **[UDOT](https://www.udottraffic.utah.gov/developers/doc):** weather stations with a free developer key. Terms not found.
- **[Lift status registry](https://snow.0-21.co.uk/attribution):** its author reports that Vail Resorts and Resorts of the Canadian Rockies pages are not disallowed by robots.txt, with no licence. That is one person's reading, so read each site's own terms before saving anything.

**Could not be read:** Glacier National Park BC profiles and Rogers Pass weather (FRDR), Météo-France's API, the Pyrenees satellite maps, the USGS Colorado drone lidar (blocks automated readers), RAWS terms, Cairngorm's disclaimer. The first four are worth opening by hand.

### Still only seen as search results

[Gallatin pits](https://www.mtavalanche.com/snowpits) (may be SnowPilot's), [Chugach observations](https://www.cnfaic.org/view-observations/page/13/), FEMS, Colorado mountain airport weather stations, [OpenTopography Southern Sierra](https://portal.opentopography.org/datasetMetadata?otCollectionID=OT.042013.26911.1), [AEMET](https://opendata.aemet.es/dist/index.html), [Turkey snow depths](https://www.mgm.gov.tr/sondurum/kar-kalinliklari.aspx), [Mendoza mountain stations](https://aquabook.irrigacion.gov.ar/475_0).

### Still nothing

No record of past lift wind holds turned up in any country, no open pit set for India, Georgia, Turkey, New Zealand or Australia, and no pit set made of paired north and south slopes. [This registry](https://snow.0-21.co.uk/attribution) lists 100+ live lift status feeds and their terms (read by a helper), which could let us start saving our own history where a feed's terms allow it.

## Still missing

- North American avalanche-terrain pits, and pits on sunny slopes: nothing new and open turned up. The NASA SnowEx pits and asking Avalanche Canada are the two leads.
- Pits from New Zealand, South America, the Caucasus, Central Asia and the Himalaya.
- Station networks in Japan's mountains, Chile and Argentina were not properly searched.
- Alberta, Yukon, France's wind data and US RAWS terms at their home site were seen only as search results.
