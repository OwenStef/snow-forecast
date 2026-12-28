import pandas as pd,numpy as np,urllib.request,io,concurrent.futures as cf
B='https://noaa-ghcn-pds.s3.amazonaws.com/'; get=lambda u:urllib.request.urlopen(B+u,timeout=120).read().decode()
s=pd.read_fwf(io.StringIO(get('ghcnd-stations.txt')),colspecs=[(0,11),(12,20),(21,30),(31,37),(38,40),(41,71)],names='id lat lon elev st name'.split()); v=pd.read_csv(io.StringIO(get('ghcnd-inventory.txt')),sep=r'\s+',names='id lat lon el a b'.split()); ok=set(v[(v.el=='SNOW')&(v.b>=2026)&(v.a<=2025)].id)
s=s[s.id.isin(ok)&s.id.str.startswith('US')&(s.lon<-103)&(s.lat>31)&~s.st.isin(['AK','HI'])&((s.elev>=1524)|((s.elev>=762)&s.st.isin(['WA','OR','ID','MT'])))]; p=pd.read_csv('../bt/points.csv'); f=np.load('../bt/out/fac_water.npz')['S2 own']; p['f']=f; p=p[p.f!=1.08]
D=np.hypot((s.lat.values[:,None]-p.lat.values)*111.2,(s.lon.values[:,None]-p.lon.values)*111.2*np.cos(np.radians(42))); D[abs(s.elev.values[:,None]-p.elev.values)>250]=1e9; j=D.argmin(1); s['km']=D.min(1); s['f']=p.f.values[j]; s['sntl']=p.id.values[j]; s.loc[s.km>5,['f','sntl']]=[1.08,'']; s=s.copy()
def one(i):
    try: d=pd.read_csv(io.StringIO(get(f'csv/by_station/{i}.csv')),low_memory=False); d=d[d.ELEMENT.isin(['SNOW','PRCP'])&(d.DATE>=20241025)&d.Q_FLAG.isna()]; return d[['ID','DATE','ELEMENT','DATA_VALUE','OBS_TIME']]
    except Exception as e: print(i,repr(e)[:80]); return None
with cf.ThreadPoolExecutor(24) as e: g=pd.concat([x for x in e.map(one,s.id) if x is not None])
g['OBS_TIME']=g.OBS_TIME.astype(str); g.to_parquet('obs/ghcn.parquet'); n=g[g.ELEMENT=='SNOW'].groupby('ID').size(); s=s[s.id.map(n).fillna(0)>=60]; s['src']='GHCN'; s.to_csv('points.csv',index=False); print(len(s),'observers',s.sntl.nunique(),'SNOTEL',s.f.describe().round(2).to_dict()); print(g.OBS_TIME.value_counts().head(6)); print(s[['name','st','elev','km','f']].head(3).to_string())
