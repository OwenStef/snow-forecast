export PTS=lpts2.csv
S="2023-11-10 2026-05-13 0 st"; R="2026-09-25 2026-12-27 1200 run"
{ for m in ecmwf_ifs025 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon ukmo_global_deterministic_10km meteofrance_arpege_world025 cma_grapes_global cmc_gem_gdps; do echo "wind_gusts_10m $m stitched $S"; done
for m in ecmwf_ifs025 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon_global_native ukmo_global_deterministic_10km meteofrance_arpege_world025 cma_grapes_global cmc_gem_gdps_15km; do echo "wind_gusts_10m $m run $R"; done
for v in u v; do for m in ecmwf_ifs025 ncep_gfs025; do echo "wind_${v}_component_700hPa $m stitched $S"; echo "wind_${v}_component_700hPa $m run $R"; done
for m in ecmwf_ifs025 ncep_gfs013 ncep_hrrr_conus meteofrance_arpege_world025; do echo "wind_${v}_component_10m $m stitched $S"; echo "wind_${v}_component_10m $m run $R"; done; done
for v in speed direction; do for m in ncep_nbm_conus ukmo_global_deterministic_10km; do echo "wind_${v}_10m $m stitched $S"; echo "wind_${v}_10m $m run $R"; done; done; } | xargs -P4 -L1 sh -c 'VAR=$0 OUT=l3_$0 timeout 3000 python3 models2.py "$@" || echo FAILED $0 $1 $2' 
echo ALLDONE
