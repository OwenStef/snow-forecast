import numpy as np,pandas as pd
o=pd.read_pickle('west.pkl');S=pd.read_pickle('S.pkl');k=o.k.values
MS=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','ncep_nbm_conus','ncep_hrrr_conus','dwd_icon','cmc_gem_gdps_15km','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']
awdb=S.src.values[k]=='awdb'; elev=S.elev.values[k]; reg=S.region.values[k]; day=(o.t0.values//86400).astype(int); D0=day.min(); wk=(day-D0)//7
# SNOTEL depth change
a=pd.read_pickle('awdb.pkl');a=a[a.el=='SNWD'].copy();a['d']=pd.to_datetime(a.date.str[:10]);ix={i:n for n,i in enumerate(S.id)}
p=a.assign(v=a.v.astype(float)).pivot_table(index='d',columns='id',values='v').asfreq('D');dd=p.diff();
st=dd.stack().rename('dep').reset_index();st['k']=st.id.map(ix)
tz=S.tz.values;st['t0']=(st.d.astype('datetime64[s]').astype('int64')-np.where(np.isfinite(tz[st.k]),tz[st.k],-8)*3600).astype(int)
DEP=o[['k','t0']].merge(st[['k','t0','dep']],how='left').dep.values
PR=o.PRCP.values/25.4;SW=o.WTEQ.values/25.4;SN=o.SNOW.values
