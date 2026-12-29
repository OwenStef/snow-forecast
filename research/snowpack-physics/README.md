# How a snowpack develops, and where our model goes wrong

December 28, 2026. Question: which physics does the Snowpack tab get wrong, and what should be tested next? Nothing here is on the site yet.

## Short answer

**The page gives the snow too much heat from cloudy skies.** Its formula treats every cloud as a thick, low one. Changing one number (0.976 to 0.88) made these differences at 24 SNOTEL stations over three winters, with the page's own weather source:

| Flat ground, against the station | Now | Changed |
|---|---|---|
| Day half the snow had melted (middle station) | 11 days early | 2 days early |
| Snow depth, typical miss, March to May | 32% | 15% |
| Snow depth, typical miss, December to February | 18% | 11% |
| Snow water, typical miss, December to February | 11% | 16% (could be chance) |
| Snow water, typical miss, March to May | 19% | 19% |
| Share of the April 1 snowpack that is wet | 66% | 62% |

The number was set on NOAA radiation stations, not on snow. All three winters improved in depth and melt timing. It has **not** been scored on pits, and it is for flat ground only.

## The physics, and how our model treats it

| Process | What the studies say | What we do | Verdict |
|---|---|---|---|
| Heat from the sky | Clouds glow, clear dry air hardly does. High, thin cloud adds little. | A formula from air temperature, humidity and total cloud, with overcast sky at 0.976 of a perfect emitter | **Wrong.** At three NOAA stations it is 20 W/m² too strong with the page's cloud data, and 37 too strong when overcast |
| Temperature gradient | Above roughly 10 °C per meter, grains turn into facets. Below, they round, slowly: [55 days at a steady temperature](https://www.cambridge.org/core/journals/annals-of-glaciology/article/parameterization-of-the-shear-strength-of-faceted-crystals-during-equitemperature-metamorphism/03DCF1BCCF022C773EF5CE79C378217A) left grains that looked round. There is [no single threshold](https://www.cambridge.org/core/journals/annals-of-glaciology/article/metamorphism-of-dry-snow-as-a-result-of-temperature-gradient-and-vapor-density-differences/3D94F66D6727FCBC6D82367393AE77C7): warm, light snow changes faster | SNOWPACK does this | Fine, if the surface temperature is right. It depends on the sky heat above |
| Old facets | They outlast the gradient that made them. In 1,785 real pits, 86% of facet layers deeper than 40 cm sit in a gradient under 10 °C per meter, and 52% under 5 | Kept by SNOWPACK | Rule: never remove a facet layer because today's gradient is weak |
| Facets beside crusts | Dry snow on a wet layer can facet [in hours to a day](https://www.eoas.ubc.ca/~mjelline/453website/eosc453/E_prints/newfer06/2005RG000176.pdf) | The naming step, since pull request 68 | Done |
| Facets near the surface | Sun warms just under a surface that loses heat to a clear sky. [Hours are enough](https://www.cambridge.org/core/product/82A01E028E56ABB203C469B7B048B952/core-reader), and sunny slopes get more | SNOWPACK, 15 minute steps | Too much sky heat should weaken this. Not tested |
| Vapor moving up | It thins the bottom of cold, shallow snow by [5 to 20%](https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2020.00249/full) and little in the Alps | Off | Small for us. Part of "too dense at the base" |
| Ground | Near 0 °C under deep snow, colder under thin snow | Fixed at 0 °C | Fair for deep snow. In December to February, 54% of pits under 80 cm deep had ground at or below -1 °C, against 13% over 150 cm. Thin snow gets too steep a gradient |
| Settling | Weight and warmth press snow together | SNOWPACK | 10 to 16% too dense most of the winter, before and after the change. [Another validation](https://tc.copernicus.org/preprints/9/2655/2015/tcd-9-2655-2015.pdf) also found it too dense near the base |
| Wind packing | Wind hardens snow [only when it moves it](https://infoscience.epfl.ch/record/234163) | Density of new snow rises with wind at every point, no snow is moved | Probably too much in sheltered places and too little on ridges |
| Wind and warm air on snow | Wind stirs heat into the snow | Open, smooth ground everywhere, with grid wind | At sheltered stations 40% of the wind held snow longer, but left too much water. Half the wind already failed on pits |
| Surface hoar | Grows on clear, humid nights with [wind under about 4 m/s](https://eprints.soton.ac.uk/204115/1/Stossel_et_al_2010.pdf) and often survives the day. In [one large test](https://tc.copernicus.org/articles/9/1523/2015/tc-9-1523-2015.pdf) SNOWPACK caught the pattern, not the size | SNOWPACK | Too much sky heat should stop some of it. Not tested |
| Weak layers gaining strength | About [50 to 60 Pa per day](https://www.slf.ch/fileadmin/user_upload/WSL/Mitarbeitende/schweizj/Schweizer_etal_Temporal_evolution_slab_WL_aval_formation_ISSW_2026.pdf) on average, slower after 2 to 3 weeks. Easier to miss, still able to spread | Not shown | Do not drop a layer from the list for being old |

## Rules every profile should follow

1. No new snow right under a buried crust. (Done.)
2. Facets on at least one side of most buried crusts. (Done.)
3. Old facets stay facets while they are dry and buried. Rounding takes weeks, and "rounding facets" comes first.
4. Wet snow is at 0 °C. Once refrozen it is melt forms, and it never turns back into new snow or rounded grains.
5. No surface hoar on a day with strong wind, and none forming in a dry wind.
6. No sharp depth hoar at the base of a deep, warm pack that never had a thin, cold spell.
7. A dry north slope and a wet south slope can exist on the same day. A wet north slope with a dry south slope cannot, below the same sky.

Rules 3 to 7 follow from the physics. How often real pits break them has not been counted.

## Why this may explain known misses

- **April layer types.** An earlier test found that calling the model's melted layers melted helped in one set of spring pits and hurt in another, "because the model melts through too early". This is a cause of that.
- **Too much crust and melt, too few facets on sunny slopes.** The page halves the steepness of sunny slopes because at full steepness they melted too much. Some of that melt came from the sky, so the halving may no longer be needed.
- **Too shallow in spring and in California.**
- **Not explained:** snow about 12% too dense, windy alpine places that come out too deep, and too much snow on steep slopes. The model moves no snow by wind or by sliding.

## What to test next, in order

| | Test | Why | Pass if |
|---|---|---|---|
| 1 | Overcast emissivity 0.88 in `forcing.mjs`, then **refit** the depth stretch and the grain-type weights, which were learned with the old error in them | Above | Depth and types improve on tuning pits, then on pits nobody has scored |
| 2 | With 1 in place, real steepness on sunny slopes again | It failed before with the old sky heat | Types by aspect improve |
| 3 | With 1 in place, name melted layers as melted in spring | It gained 28 points in one set and lost 26 in the other | No set loses |
| 4 | Why there is now 8 to 12% too much water in midwinter. `forcing.mjs` takes the larger of gauge and pillow each day, so noise only adds | The old error may have hidden it | Water within 5% at stations |
| 5 | Low, middle and high cloud apart. High cloud is colder and thinner | Total cloud misses this. The page's source has all three | Sky heat error under 25 W/m² at the NOAA stations (27 with the change above) |
| 6 | HRRR's own sky heat plus 10 W/m² where HRRR covers | It is closer hour by hour: 22 W/m² typical error against 38 for ours | Beats 1 on pits |
| 7 | Ground colder than 0 °C under thin snow | Measured above | Better base layers where snow is under 80 cm |
| 8 | Snow sliding off slopes over 35 to 40° | Steep slopes come out too deep | Fewer misses at the lidar sites, without hurting pits |

## What failed or stayed unclear

- HRRR's sky heat as it is runs 10 W/m² too weak. It fixed depth but melted 6 days late.
- The first check of the page's cloud data gave a poor match because one missing day had shifted one station. The numbers here are from after that fix.
- Fitting all three formula numbers instead of one did not hold up when a station was left out.
- With HRRR weather, winter 2025-26 improved less (14 days early to 8). That winter had little snow and few usable days in spring.
- 1 °C colder air gave a similar gain on top. Some SNOTEL thermometers have a [known error](https://www.nrcs.usda.gov/resources/guides-and-instructions/air-temperature-bias-correction), but we do not know which of ours are corrected.
- NOAA's three stations are open and lower than ski terrain. No free high mountain record was tested.

## Files

`scripts/` in order: `get-*` download, `run-*` run the page's own SNOWPACK, `score-*` compare. Paths point to `/tmp/ph`. `run-ecmwf.mjs` uses the page's weather source, `run-hrrr.mjs` uses HRRR. Names in results: `base` is the page today, `cal2` is the change above, `cal` is the same number with cloud counted straight instead of squared, `hrrrlw` is HRRR's sky heat, `hrrr10` adds 10 W/m², `calm` has 40% of the wind and `cool` is 1 °C colder. `ifs.py`, needed by `get-ecmwf.py`, is in [pit-model/scripts](../pit-model/scripts/ifs.py). The pits are not in the repo.

Data: SNOTEL (USDA), SURFRAD (NOAA), HRRR through dynamical.org (CC BY 4.0), ECMWF through Open-Meteo's archive on AWS (CC BY 4.0).
