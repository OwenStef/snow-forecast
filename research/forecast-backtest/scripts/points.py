import pandas as pd,numpy as np
s=pd.read_csv('obs/snotel_st.csv'); g=pd.read_parquet('obs/ghcn_st.parquet'); h=pd.read_parquet('obs/ghcnh_st.parquet'); d=pd.read_parquet('obs/ghcn.parquet')
p=d[d.el=='PRCP']; ok=lambda a,b,n:set(p[p.date.between(a,b)].groupby('id').size().loc[lambda v:v>=n].index)
a=ok('2026-09-25','2026-12-21',50)|ok('2024-11-01','2025-04-30',110)|ok('2025-11-01','2026-04-30',110)
g=g[g.id.isin(a)]
x=pd.concat([pd.DataFrame(dict(id=s.stationTriplet,lat=s.latitude,lon=s.longitude,elev=s.elevation*.3048,src='SNTL')),g[['id','lat','lon','elev','region','place','km']].assign(src='GHCN'),h[['id','lat','lon','elev','region','place','km']].assign(src='HH')])
x=x.reset_index(drop=True); x.to_csv('points.csv',index=False); print(x.src.value_counts())
