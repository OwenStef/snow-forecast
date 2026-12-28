Written December 27, 2026, before any forecast was compared with any measurement.

Question: is the Weather Service (NWS) gust or the site's model average gust closer to measured gusts at exposed stations near western ski areas? Tahoe first.

Measured value: highest gust from 6 AM to 6 PM local time. Needs at least 10 of 12 hours. mph.
Stations: within 12 miles of a ski area on the site, no lower than 300 ft below its base, gust reported in over 300 hours.
Owners used: federal and state fire weather stations (RAWS) sent through NOAA, state road stations (RWIS), mountain airport-type stations, SNOTEL. All read from Iowa State (public domain) or USDA. Not used: Synoptic, MesoWest, CDEC, and any station whose owner is unclear.
Exposed: at least 50 m above the mean of 48 points 0.5, 1 and 2 km away, and higher than at least 70% of them. Everything else is "other" and is reported separately, never mixed in. Terrain only: it cannot see trees.
Bad readings: drop over 120 mph; drop a reading over 45 mph that is more than 2.2 times both neighbouring hours; drop a day whose highest gust is under 3 mph or that has 3 or more daytime hours at exactly 0 (frozen or broken).

Forecasts, both at the station's own point:
- NWS: NDFD gust grid, issue nearest 21 UTC the day before (day 1). Highest value for hours 6 AM to 5 PM. The same issue is used for the day after (day 2).
- Average: 12 UTC runs the day before. Each model's highest hourly gust in the same 12 hours, then a plain mean, as engine.mjs does. Models with gusts: ECMWF, GFS, NBM, HRRR (day 1 only), ICON, UK Met, ARPEGE, CMA. Canada's GEM has no archived runs, so it is left out and its effect is checked separately.

Main test: day 1, exposed stations, September 26 to December 26, 2026. Average miss (MAE) and bias. NWS wins if its MAE is lower and a bootstrap that resamples whole days puts 95% of the difference on its side. Same test for Tahoe alone.
Decision tests: (a) days when either forecast says 45 mph or more; (b) 55 mph, where the site says lifts may close: hits, misses, false alarms; (c) days when NWS says 55+ and the average does not: what was measured.
Second test: December 1, 2025 to March 31, 2026. The archive then holds only each model's first hours, so the average gets an unfair head start of about a day. If NWS still wins, that is strong; if it loses, that is weak evidence.
