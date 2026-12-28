# Snow science for better forecasts

December 28, 2026

The best route is a modeled profile for each aspect, tied to SNOTEL snow water and depth and tested blind against real pits. Published models find buried weak layers often enough to be useful, but with many false alarms. Automated danger ratings come close to human ones in Switzerland. I found no public-data system in the US that does.

**How to read this.** Linked numbers are published results. Lines marked *Inference* are my own reasoning, and *Tested here* means I ran it on December 28. Confidence is my judgment that the idea will beat a simple guess.

## Ranked ideas

### 1. Test a professional, the model and a simple guess on the same pits

The benchmark should be an experienced professional who knows the area. I found no study that scores how well an expert can predict a profile from weather and SNOTEL alone.

- **Data:** about 40 pits with date, elevation, slope and aspect. A professional sees only the weather and SNOTEL, and writes the expected layers before opening the pit.
- **Test:** score the professional, the model and a simple guess (“same layers as the last pit nearby”) on the same list: each weak layer and crust, its depth within 10 cm, and layers called that weren’t there.
- **Similar work:** none found. With 40 pits, a true 80% would measure anywhere from about 68 to 92%.
- **Confidence:** high that it is worth doing first. It shows which layer types to trust and where professional reasoning beats the model.

### 2. Profile by aspect, tied to SNOTEL

- **Data:** SNOTEL water, depth and temperature; sun, humidity, wind and cloud from HRRR; slope and aspect from free elevation tiles.
- **Method:** run flat ground plus north, east, south and west at 38°, as [Colorado’s avalanche center does](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_O4.03.pdf). Match the flat run to SNOTEL, then change only sun, temperature and wind for the slopes.
- **Test:** a 0 to 1 [profile similarity score](https://gmd.copernicus.org/articles/14/239/2021/), plus hits and false alarms for each layer type, on winters not used for tuning.
- **Similar work:** at one Montana meadow, station-driven runs scored [0.53 and 0.58 on two dates, against 0.52 and 0.47 from HRRR](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_P1.26.pdf).
- **Confidence:** medium for the general structure, low for the exact depth of thin layers.

### 3. A daily record of the snow surface, by aspect

- **Idea:** each dry day, note what the weather could have formed on each aspect: surface hoar, small facets, a sun crust or a rain crust. When snow buries that surface, it becomes a dated layer. This extends the layer estimate already in `public/snowpack.js`.
- **Data:** the same as idea 2, without a full physics model.
- **Test:** compare dated layers with pits. It must beat the existing flat-ground estimate and a constant guess.
- **Similar work:** in western Canada, models found [up to 80% of surface hoar layers with few false alarms, and up to 90% of facet layers with many](https://nhess.copernicus.org/articles/24/2727/2024/).
- **Confidence:** medium to high for rain crusts and long dry spells, medium for surface hoar and sun crusts.

### 4. How unusual the new load is

- **Idea:** show new snow water over 1, 3 and 7 days beside that station’s own history, such as “more than 95% of 3-day periods in January”. It is a measured fact, with no statement about stability.
- **Data:** SNOTEL history. The station I checked goes back to 1979.
- **Test:** check the percentiles against held-out winters, and the forecast version against what fell.
- **Similar work:** near Davos, a 3-day new snow rule alone scored [0.65 on natural avalanche days, against 0.71 for a snowpack model](https://nhess.copernicus.org/articles/23/3445/2023/) (F1, where 1 is perfect).
- **Confidence:** high. It is the cheapest idea that carries real information.

### 5. A weak base indicator

- **Idea:** count the days when thin early snow sat under cold air, by elevation and aspect.
- **Data:** SNOTEL depth and temperature. The site already counts these days for flat ground.
- **Test:** compare with the lowest layers in the NASA pits described under data below.
- **Similar work:** in 44 years at Bridger Bowl, seasons with deep slab avalanches on old weak layers [generally had less precipitation from November through January](https://pubs.usgs.gov/publication/70175224).
- **Confidence:** high for thin, cold ranges such as Colorado, low for deep coastal snow.

### 6. When each aspect first gets wet

- **Idea:** estimate when sun and warmth bring the snowpack to 0 °C, by aspect.
- **Data:** the same as idea 2. Sun matters most here, so its errors do too.
- **Test:** NASA pits have snow temperature and wetness through May, on flat ground.
- **Similar work:** a Swiss wetness index [“agreed well” with wet avalanche activity but did poorly for rain on snow](https://www.wsl.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Mitterer_etal_Forecasting_tool_wet-snow_avalanche_ISSW2013.pdf). No accuracy figure was given. Air temperature alone gave many false alarms.
- **Confidence:** medium in spring, low for rain on snow.

### 7. Hours of drifting wind, and the side it loads

- **Idea:** count hours with loose snow and ridge wind over about 11 mph, and name the downwind aspects.
- **Data:** wind forecasts and ridge stations.
- **Test:** wind slabs noted in pits and observations, against the wind record.
- **Similar work:** [5 m/s (11 mph) is a common cutoff for drifting](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_O11.04.pdf), but wind speed explained only 15% of the variation in slab density. The project’s own test found forecasts 15 to 19 mph too low on days that reached 55 mph.
- **Confidence:** medium for direction, low for how much snow moved.

### Not recommended: a danger rating from weather data

A 2026 Colorado study using only public station data scored [about 0.53 (macro F1), and at best about 0.50 at High danger](https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2026.1764442/full). That is too weak to publish, apart from the rule against it.

## How layers form and change

A model can start from these published conditions. They are averages, and each will miss cases.

| Layer | What makes it | What a model should watch |
| --- | --- | --- |
| Facets and depth hoar | A temperature change of [more than about 10 °C per meter](https://www.eoas.ubc.ca/courses/atsc113/snow/met_concepts/07-met_concepts/07de-rounding-faceting-snow-crystals/); thin snow and clear, cold nights | Snow depth and air temperature |
| Near-surface facets | Strong changes in the top few centimeters, sometimes [within hours in sun](https://www.cambridge.org/core/product/82A01E028E56ABB203C469B7B048B952/core-reader) | Sun, clear sky and humidity |
| Surface hoar | Clear nights with [humidity mostly 60 to 90% and wind under 4 m/s](https://eprints.soton.ac.uk/204115/1/Stossel_et_al_2010.pdf) at one Davos plot | Humidity, cloud and wind |
| Sun crust | Sun melts the surface and it refreezes, [even in air below freezing](https://avalanche.org/avalanche-encyclopedia/sun-crust) | Sun on that slope, not on flat ground |
| Wind slab | Drifting from [about 5 m/s, with published values from 3 to 11](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_O11.04.pdf) | Ridge wind and loose snow |

- **Weak layers last.** In a sample of 39 avalanches and collapses on facets over crusts, failures came [6 to 70 days after burial](https://arc.lib.montana.edu/snow-science/objects/ISSW2024_P1.10.pdf).
- **Temperature makes the weak layer and precipitation makes the slab.** That was the main result of a [sensitivity study at one Swiss site](https://nhess.copernicus.org/articles/20/2873/2020/).
- *Inference:* with the ground at 0 °C, average snow surface temperatures of -5 °C pass the facet threshold in snow under about 50 cm, and -10 °C in snow under about 100 cm. That is why a thin early pack matters so much.

## What aspect, elevation and wind do

Sun is the biggest difference between aspects that can be calculated without a weather model.

*Chart: In late December a south slope gets about 11 times the sun of a north slope (Calculated here with a simple clear-sky formula. No clouds, terrain shade or reflected sun)*

Sun on a clear day, megajoules per square meter, 35° slope at 39° N\
December 28 · March 15

- **Shady slopes keep weak snow.** Steep, high north and east slopes are where [facets and surface hoar are most likely to form](https://www.eoas.ubc.ca/courses/atsc113/snow/met_concepts/07-met_concepts/07h-aspect-effects/). South and west slopes melt and refreeze more.
- **Accidents follow that pattern in Utah.** North, northeast and northwest slopes had [82 of 114 avalanche deaths](https://utahavalanchecenter.org/blog/24973), about 72%. This also reflects where people go for good snow.
- **Aspect alone is not enough for surface hoar.** One Davos study found [no link between aspect and crystal size over the whole area](https://www.slf.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Feick_etal_SurfaceHoar_Variability_2006JF000587.pdf). Wind mattered most, and shady slopes kept it longer.
- **Stability varies within an aspect.** On Swiss days rated Considerable, [about half the profiles were poor or very poor](https://www.wsl.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Schweizer_etal_Verification_CRST_2003.pdf), so the other half were not. One profile cannot speak for a whole slope.
- **A SNOTEL station is not the slope.** Station depth was within [10% of the surrounding snow in 27 of 53 surveys, and within 20% in 40](https://instaar.colorado.edu/uploads/publications/Meromy_2013_SubgridVariaofSWEatOperSnowStations.pdf).

## How accurate models have been

Models are good at saying which kind of layer to look for, and weak at saying what is there on a given day.

| Study | What was tested | Result |
| --- | --- | --- |
| [Western Canada, 10 winters](https://nhess.copernicus.org/articles/24/2727/2024/) | Weak layers against forecasters’ lists | At best 75% found, with 40% of the model’s layers correct. Daily agreement on instability rarely above 50% |
| [Same study, crusts](https://nhess.copernicus.org/articles/24/2727/2024/) | Crusts against the same lists | Under 50% found, close to no skill. The runs used flat ground, where sun crusts never formed |
| [Western Canada, snow depth](https://tc.copernicus.org/articles/16/3393/2022/) | Layers after correcting precipitation | Similarity 0.79 to 0.91 at two deep-snow sites, 0.50 in thin Rockies snow |
| [Swiss instability model](https://tc.copernicus.org/articles/16/4593/2022/) | Stable or unstable profiles | 88% correct on profiles, but 73% on avalanche days |
| [Swiss danger model](https://nhess.copernicus.org/articles/22/2031/2022/) | Danger level against forecasters | 72 to 78% agreement |
| [Three Swiss models, three winters](https://nhess.copernicus.org/articles/25/3333/2025/) | Models against human forecasts, scored on real avalanches | Humans better overall by a small gap, clearest for human-triggered avalanches |
| [Colorado, station data only](https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2026.1764442/full) | Danger level against forecasters | Macro F1 of 0.53 |
| [Pacific Northwest crusts](https://digital.lib.washington.edu/researchworks/bitstreams/7087cdbb-bffc-4410-89a3-4ad0d1510374/download) | Crust or no crust, 122 pit days | About 80% correct. Pits had a crust on 86% of days, so always saying “crust” would have scored higher |

- **The Swiss results don’t transfer directly.** Those models rest on a dense mountain station network and decades of consistent ratings.
- **US centers already run models, mostly for forecasters.** Utah’s runs [twice a day at 15 or more sites](https://www.tarmac.io/work/utah-avalanche-center/). Its builder reports a 0.86 correlation with human forecasts, with no independent check or false alarm rate.

## How forecasters reason, and how often they are right

Published forecasts matched later assessments 73 to 84% of the time. Those are danger ratings made with field observations, so they say little about how well anyone predicts snowpack structure.

| Forecasts | Checked against | Agreement |
| --- | --- | --- |
| [Colorado, 1,170 assessments](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_O5.02.pdf) | Expert hindsight | 84%, with misses split about evenly |
| [Switzerland, 9,543 comparisons](https://www.slf.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Techel_Schweizer_Forecast_verification_2017.pdf) | Local estimates | 76%, too high 20%, too low 4% |
| [Western Canada, 3,752 bulletins](https://arc.lib.montana.edu/snow-science/item/2806) | Same-day assessments | 73%, falling as danger rises |

[LaChapelle’s 1980 paper](https://www.cambridge.org/core/product/E5FCD7C5383FAF839493CD4A4804AAB4/core-reader) is still the clearest account of the reasoning:

- **Start with the first snow.** Each forecast updates the last one, so a model should run from October and not from last week.
- **Look for evidence that overlaps.** Four forecasters listed 31 factors between them and shared only one, wind. Their scores were still similar.
- **Direct signs beat weather.** A recent avalanche or a failed test says more than any amount of weather data. A weather-only tool lacks the best evidence.

*Inference:* The written reasoning of professionals could become the model’s rules. For each blind prediction, the professional would note the two or three facts that decided it.

## Rules professionals use

The most repeated pattern is simple: a dry, clear spell weakens the snow surface, then a storm buries it. Forecasters date the layer by that storm.

| Event | Rule | Who and where |
| --- | --- | --- |
| Clear, dry spell | Four cold, clear days were enough to make widespread surface facets | [Greg Gagne, Utah Avalanche Center](https://utahavalanchecenter.org/blog/42783), intermountain |
| Clear, dry spell | A weak faceted layer formed in 36 hours. Of 51 avalanches studied, 59% failed on surface facets and 31% on surface hoar | [Birkeland, Johnson and Schmidt](https://mtavalanche.com/node/14003), southwest Montana |
| Thin snow | Over 3 ft deep, only the old surface was weak and it was healing. Under 3 ft, the whole base was weak | [Mark Staples, Gallatin avalanche center](https://www.mtavalanche.com/blog/snowpack-tug-war), January 2025, southwest Montana |
| Thin snow and cold | Dry, cold spells of 15, 8 and 5 days kept a 50 to 100 cm snowpack weak until a big late-December storm | [Avalanche Canada](https://avalanche.ca/blogs/2022-23-dps-formation), interior British Columbia and Rockies |
| Dry early winter | Seasons with under 308 mm (12 in) of water from November through January had deep slabs 72% of the time, against 8% in wetter ones | [Marienthal and others](https://avalanche.org/wp-content/uploads/2018/08/15_CRST_Marienthal_etal_DeepSlabs.pdf), Bridger Bowl, Montana |
| Rain or thaw | Facets form beside the crust when under 30 cm of dry snow covers the wet surface before a dry, cold spell | [Schwartz and Anderson, in a 2024 review](https://arc.lib.montana.edu/snow-science/objects/ISSW2024_P1.10.pdf), several climates |
| Surface hoar | Cold, clear nights with wind under about 3 mph. Sun, wind or rain destroys it before burial | [AIARE course](https://sites.google.com/avtraining.org/aiare-2-online/uncertainty-source-conditions/persistent-weak-layers), [avalanche.org](https://avalanche.org/avalanche-encyclopedia/snowpack/weak-layer/persistent-weak-layers/surface-hoar-2/) |
| New load | About 12 inches of cohesive snow on an old weak layer is an important threshold | [Sierra Avalanche Center](https://www.sierraavalanchecenter.org/blog/anticipate-conditions/), maritime |
| New load | Compare new water with what was there. A station going from 1.3 to 5.5 inches (up 323%) was a warning sign | [Gallatin avalanche center](https://www.mtavalanche.com/blog/increase-snowpack-december-2025), southwest Montana |
| New load | Adding 20 to 30% of the snowpack’s water is a concern, mostly in cold inland climates | [Pro 2 course, crediting Seligman](https://sites.google.com/avtraining.org/pro2online/module-2-avalanche-hazard-risk-assessment/risk-assessment-hazard-assessment-forecasting-heuristics) |
| Age | Natural avalanches on surface hoar usually stop 3 to 4 weeks after burial. November facet layers can wake up again in spring | [Haegeli and McClung](https://ibis.geog.ubc.ca/avalanche/pubs/HaegeliMcClung_2003_AvalCharacteristicsColumbiaMtns_CRST.pdf), Columbia Mountains |
| Depth | Suspect layers 20 to 85 cm down, softer than one finger, with facets or surface hoar over 1 mm | [Jamieson and Schweizer](https://www.wsl.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Jamieson_Schweizer_ChecklistProfiles_2005.pdf), Columbia Mountains |

- **How good the best-tested rules are:** the pit checklist flagged 75% of skier-triggered slopes and cleared 66% of the others, on 54 test profiles. The dry early winter rule caught 96% of deep slab seasons, but 28% of its warnings were false.
- **Why guessing a fixed depth works so well:** in skier-triggered avalanches the slab was typically [46 cm thick, and half were between 30 and 63 cm](https://www.wsl.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Schweizer_Jamieson_SnowCoverProperties_ISSW2000.pdf). *Inference:* weather rules should choose among layers in that range, not replace the depth guess.
- **These are not safety thresholds.** Most come from one place or one winter, and avalanches happen outside them.

### What to test first

1. **Dry spell, then storm.** Date every spell of 4 or more dry days that ended in a storm. Pick the buried surface that lies 20 to 85 cm down, favoring clear, cold spells and heavier storms.
2. **Thin base.** If the snow stayed under 3 ft through a cold early winter, also name the base.
3. **Rain or thaw, then thin snow, then cold.** Add the crust as a candidate when under 30 cm covered it.

*Inference:* the 4-day minimum and the order are mine. Tune the number of days and the storm size on tuning pits only.

### What avalanche courses teach

Courses agree with the forecasters on dry spells and thin snow. They add temperatures, storm sizes and how long each problem lasts.

| Topic | Rule | Course or source |
| --- | --- | --- |
| Weak base | Long periods with highs and lows at or below about 15 °F favor weak layers. Depth hoar needs less than about 3 ft of snow | [COMET avalanche weather course](http://stream1.cmatc.cn/pub/comet/MountainMeteorology/AvalancheWeatherForecasting/comet/afwa/avalanche/print.htm) |
| Surface hoar | Calm, clear nights at or below about 14 °F, wind under about 10 mph. AIARE says about 3 mph | [COMET](http://stream1.cmatc.cn/pub/comet/MountainMeteorology/AvalancheWeatherForecasting/comet/afwa/avalanche/print.htm), [AIARE 2](https://sites.google.com/avtraining.org/aiare-2-online/uncertainty-source-conditions/persistent-weak-layers) |
| Storm size | 12 inches of snow or 1 inch of water in 24 hours, or about 1 inch of snow an hour | [COMET](http://stream1.cmatc.cn/pub/comet/MountainMeteorology/AvalancheWeatherForecasting/comet/afwa/avalanche/print.htm) |
| Wind | 6 inches or more of new snow with 20 to 60 mph wind for 6 hours or more is a high-risk mix | [COMET](http://stream1.cmatc.cn/pub/comet/MountainMeteorology/AvalancheWeatherForecasting/comet/afwa/avalanche/print.htm) |
| Warming | About 15 °F in under 12 hours, or above freezing for more than 24 hours | [COMET](http://stream1.cmatc.cn/pub/comet/MountainMeteorology/AvalancheWeatherForecasting/comet/afwa/avalanche/print.htm) |
| Storm layers | They react once buried about 10 inches (25 cm), usually for a few hours to 48 hours | [AIARE 2 manual](https://www.nemountaineering.com/wp-content/uploads/2017/01/AIARE-2-Chapter-1.pdf) |
| Settling | 15 to 20% in 24 hours is generally good. Over 30% is linked to avalanches | [AIARE 2 manual](https://www.nemountaineering.com/wp-content/uploads/2017/01/AIARE-2-Chapter-2.pdf), [Pro 2 course](https://sites.google.com/avtraining.org/pro2online/module-2-avalanche-hazard-risk-assessment/risk-assessment-hazard-assessment-forecasting-heuristics) |

### Clues the model could be missing

- **Inversions may point to surface hoar.** In the Wasatch, the strongest inversions came [2 to 3 weeks before avalanches on persistent weak layers](https://static1.squarespace.com/static/65a618a7b381d0670ea220c5/t/6ab5e118bed6ec05a6c3ea8e/1790304536060/ISSW_2026_Technical_Program_WEB_POSTERS_V18_ORAL_NAMES_STANDARDIZED.pdf), and the authors link them to surface hoar. A Flathead forecaster also tied [a week of inversions to several weak layers](https://archive.flatheadavalanche.org/forecast-corner). *Inference:* low stations colder than high ones could flag this without a humidity forecast.
- **Dry snow on wet snow can facet within hours.** In [seven lab tests](https://www.cambridge.org/core/journals/annals-of-glaciology/article/heat-flow-from-wet-to-dry-snowpack-layers-and-associated-faceting/CCA366E2EC732284BC30B36E6CF410FB), facets formed above the wet layer every time, and within 5 hours in four. The control blocks without a wet layer had none. So this rule may not need a long dry spell.
- **Sunny slopes need their own rule.** Long, clear spells form [facets just under the surface on wind-sheltered south slopes](https://utahavalanchecenter.org/blog/100518), beside a thin crust.
- **Cold slows healing.** Bitter cold [keeps buried weak layers weak for longer](https://archive.flatheadavalanche.org/forecast-corner), so a layer’s age alone is not enough.

### A small check at one Idaho station

*Tested here:* the “4 or more dry days” rule on SNOTEL for two winters, against dated field reports. Each of four reported layers had a matching event, but the rule flagged too much: 7 dry spells by February 2 in the 2013–14 winter. It needs ranking by cold, length and the storm that followed. Four matches picked after the fact are an example, not a test.

## What helps a prediction and what misleads it

Professionals start from the season’s weather, name the weak layers it should have left, then change their mind when the snow shows them something different. In the accident reports we read, the weather story usually has three parts: snow on the ground early, a cold or clear spell that weakened it, then a load.

| Clue | Helps when | Misleads when |
| --- | --- | --- |
| Recent avalanches, cracks, collapses | Seen that day. Near Davos, 92% of 48 days with shooting cracks and 69% of 77 days with recent avalanches were rated Considerable or higher ([Schweizer, 2010](https://www.slf.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Schweizer_Obs_danger_level_ISSW2010.pdf)) | People read quiet days or other riders’ tracks as proof of safety, a trap a [Utah forecaster exchange](https://utahavalanchecenter.org/blog/56696) describes |
| New snow over three days | It is the strongest single weather clue. Alone it matched the Davos danger level 65% of the time ([Schirmer and others](https://www.cambridge.org/core/services/aop-cambridge-core/content/view/3EF5B860EFFEAF08126CF8E5E0F3A6D5/S0022143000205650a.pdf/statistical-forecasting-of-regional-avalanche-danger-using-simulated-snow-cover-data.pdf)) | It says nothing about an old weak layer. That model never predicted the lowest or highest levels |
| Yesterday’s rating | The danger is steady, about 80% of days in that study | The danger is changing, which is when a forecast matters most |
| One pit test | The danger is already Considerable. About 70% of the worst extended column results were then on unstable slopes ([Techel and others, 2020](https://nhess.copernicus.org/articles/20/1941/2020/nhess-20-1941-2020.pdf)) | The danger is Low or Moderate. Most bad results are then false alarms, and a good result still happened on some unstable slopes |
| A long run of Low danger | Never enough by itself | In northwest Montana in April 2023, authors suggest it made forecasters slow to name a persistent slab ([Flathead case study](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_P2.16.pdf)) |
| A valley station’s temperature | Setting the general rain or snow line | A rain crust forms above a station that stayed below freezing |

### What we tested

We took 65 weak or reactive layers with a dated depth from public field reports in one Idaho area, over 10 winters. For each winter we set the rules using only the other winters.

| Way of guessing the depth | Typical miss | Within 15 cm |
| --- | --- | --- |
| Always say the usual depth | 15 cm | 55% |
| Snow since the newest dry spell | 28 cm | 32% |
| Snow since the longest dry spell | 36 cm | 22% |

- **Dry spells alone don’t pick the layer.** A dry spell of four or more days followed by snow was present on 86% of days with a persistent weak layer, but also on 79% of all December to March days.
- **Cold may matter more than dry.** A night below 5°F in the past two weeks came before 56% of persistent layer reports and 37% of all days. This is one station and one of seven clues we tried, so it is only a lead. Several Montana accident reports also name a few days of extreme cold as the cause.
- **The result held on checked cases. On the 24 fully checked cases there, the usual depth still beat every simple rule. One station is not enough.** The snowpack profile work, which learns from thousands of pits, does beat a fixed guess.

### What this means for the model

1. Show several possible weak layers in order, not one. False alarms are preferred to misses, so the list should lean long.
2. Say plainly when the weather is changing, since forecasts were right 61% of the time on days when danger rose and 86% when it fell ([Techel and Schweizer, 2017](https://www.slf.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Techel_Schweizer_Forecast_verification_2017.pdf)).
3. Never let a quiet spell remove an old weak layer from the list.
4. Put recent avalanches and field reports above anything the model says.

## Weather models that can drive SNOWPACK

Conference papers have run SNOWPACK on several weather models. HRRR is the most useful for us, because it is free, covers the lower 48 and has a long archive.

| Weather model | Where it was used | How it did |
| --- | --- | --- |
| HRRR, 3 km (NOAA) | [Bridger Range, Montana](https://pubs.usgs.gov/publication/70248039), against a weather station and 10 snow pits | Only the summary is open to me, and it gives no scores |
| HRDPS, 2.5 km (Canada) | [Western Canada](https://nhess.copernicus.org/articles/24/2727/2024/), winters 2013/14 to 2021/22 | Found up to about 75% of known critical layers, with 40% of its flagged layers being real ones. Under half of crusts |
| HRDPS and NAM nest | [Glacier National Park, Montana](https://pubs.usgs.gov/publication/70248045), wet avalanches | The summary gives no scores |
| WRF, 2 to 3 km (National Weather Service, Missoula) | Western Montana, conference paper P4.11, 2016 | Bridger Bowl scored 71% on model weather and 79% on measured weather. Precipitation was 69% too high there in 2014/15 |
| WRF, 2 and 6 km (Colorado) | [11,430 points in Colorado](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_O4.03.pdf) | Too deep, so too little depth hoar. Adding observed snow depth improved it |

### What is free

- **HRRR:** hourly back to October 2014, and full 48-hour forecasts back to July 2018, from [dynamical.org on Amazon’s open data program](https://registry.opendata.aws/dynamical-noaa-hrrr/). It is still updating and has every weather input we checked for: temperature, humidity, wind, precipitation, sunlight and longwave.
- **HRDPS:** [Open-Meteo](https://open-meteo.com/en/docs/historical-forecast-api) lists it from March 2023. It covers Canada and the northern US. I have not tested it.
- **NAM:** Open-Meteo lists it only from September 2025, with no updates since November 2026, so it is not worth building on.

### What we tested: which HRRR hours to trust for snow

I compared HRRR precipitation with SNOTEL gauges in Idaho and Utah, Colorado and Washington, December through February, in five winters between 2020 and 2026 (about 440 stations a winter).

| Forecast hours used | HRRR total as a share of the gauge (middle station, range over the winters) |
| --- | --- |
| First hour only | 56% to 76% |
| Hours 1 to 6 | 70% to 84% |
| Hours 7 to 12 | 94% to 107% |
| Hours 13 to 18 | 103% to 113% |

The freshest hours miss a lot of mountain snow. Hours 7 to 12 are close on average, but only about 6 in 10 stations land within 20%, so correcting with nearby gauges still matters. Gauges also miss some snow in wind, so the true shares may be a little lower.

## What can run free with no server

Everything ideas 2 to 7 need is available free without using the site’s daily forecast calls.

| Need | Free source | Status |
| --- | --- | --- |
| Sun, humidity, temperature, wind, cloud | Open-Meteo’s HRRR files on Amazon, from about May 2023 | *Tested here:* 145 hours of three variables at one point took 493 KB and 1.5 seconds |
| Heat from the sky (longwave) | NOAA’s HRRR files on Amazon | *Tested here:* files listed for December 27. Not in Open-Meteo’s copy |
| Snow depth, water, temperature | SNOTEL | Already used by the site |
| Slope and aspect | Terrain tiles on Amazon | *Tested here:* a tile loads, and other sites may read it |
| Physics model | [SNOWPACK](https://snowpack.slf.ch/), LGPL version 3, in C++ | Not built or run here |

*Inference:* a season since October 1 needs about 15 MB for six variables at one point. A map click could load that in the phone’s browser and finish well within five minutes. The other route is to run fixed places each day in GitHub Actions, where the full SNOWPACK program is easier to use. I’d start with fixed places, because they can be tested first.

**Limits to settle**

- **License:** Open-Meteo’s browser file reader is GPL version 2 only. The repo shows no license file, so the site owner should decide before it is added.
- **Sun errors:** at the Montana meadow, HRRR sun was [36 to 56% too high](https://arc.lib.montana.edu/snow-science/objects/ISSW2023_P1.26.pdf). Terrain shade has to be added.
- **HRRR coverage:** the main HRRR covers the lower 48 states. British Columbia, Alaska, Europe and Japan need another source.

**Real pits to test against**

- **NASA SnowEx 2021:** [247 pits in Colorado, Idaho, Montana and Utah](https://www.earthdata.nasa.gov/data/catalog/nsidc-cprd-snex21-ts-sp-1), shared without restriction. They have layers, grain type and temperature, but [no slope or aspect](https://nsidc.org/sites/default/files/documents/user-guide/snex21_ts_sp-v001-userguide.pdf).
- **SnowPilot:** [over 23,000 pits by 2021](https://communitysnowobs.org/2021/01/21/snowpilot-an-easy-way-to-plot-and-share-snowpit-data/). It says pits are available for research, but I found no reuse terms. Ask before using them.
- **Dated professional reports:** the best public source found so far that gives aspect, layers and the weather behind them.

## Sources and gaps

Sources are linked beside each claim. I read them through a page summarizer, and several long papers were cut off before the end, so reopen a link before quoting it.

- **Summary only:** the western Canada forecast accuracy study and the Bridger Bowl study. I read their abstracts and not the full papers.
- **Unclear in the source:** the Pacific Northwest thesis states 81% for crusts, but its table works out to about 80%.
- **Not opened:** a 2024 paper on starting model runs from observed profiles, which would not load. It bears on idea 2.
- **Not tested:** no snowpack model was run here, and the file reading was tried in Node, not in a phone browser.
