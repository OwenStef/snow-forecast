# Accuracy upgrade tests, 2026-12-25
Copy into the same local folder as the backtest, after `obs.py`. Run `tens.py` first (hourly rain and temperature in each measured day).
- Snow conversion: `python3 fetch.py relative_humidity_2m,snowfall_water_equivalent snow ecmwf_ifs025,ncep_hrrr_conus,ncep_gfs013,ncep_nbm_conus`, then the same for `temperature_700hPa,temperature_850hPa` (ecmwf_ifs025) and `snowfall` (ncep_nbm_conus), then `tens2.py`, `a3.py`. `d1.py` adds wind: fetch `wind_u_component_10m,wind_v_component_10m snow ncep_gfs013` in a separate folder, because `fc/` already holds airport files with those names.
- Weights: `c1.py` (left-out weeks and an early/late split), `w.py` (final weights, rounded into WEIGHTS in places.mjs).

## 2026-12-27
- Storm correction: `hr.py` (hourly SNOTEL), `s1.py` (day by day), `s2.py` (within a storm).
- Alaska: `ak2.py`, `ak3.py`, `ak4.py`. They need `prep.py` output (lead_*.npz).
- Japan and Europe: `ab1.py` picks GHCN stations near the areas, `abroad_score.py` scores precipitation. The forecasts came from `grid.py` with its North America models removed, then `fetch.py precipitation snow`.
- Japan, Austria and Switzerland against measured new snow, `abroad/`: `pts.py` picks stations, `grid2.py` and `fetch.py` get the forecasts, `sc2.py` scores them, `held.py` is the held-out test of new weights and scaling (result: nothing reliably better). `ghcn_get2.py` is the earlier GHCN download. The station downloads (JMA, GeoSphere, SLF into .pkl files) were done by hand and have no script. SLF serves only the last 7 days.
- France and Catalan Pyrenees, `france-pyrenees/` (2026-12-27): download the files named in `prep3.py` and `cat3.py` into `dl/` (addresses in `../../data-sources.md`; Catalan variables 1602, 38 and 1300), then run `prep3.py`, `pts3.py`, `grid2.py`, `fetch.py precipitation,temperature_2m snow`, `sc3.py`, `cat3.py`. Ignore `aromeTuned` after day 1: AROME stops at 50 hours.
