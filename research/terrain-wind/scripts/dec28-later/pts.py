import re,subprocess,json,io,urllib.request,concurrent.futures as cf,pandas as pd,numpy as np
J=json.loads(subprocess.run(['node','--input-type=module','-e',"import {REGIONS} from '/home/user/snow-forecast/places.mjs'; const N=['vermont','new-england','new-york','bc-new-england'];console.log(JSON.stringify(REGIONS.filter(g=>N.includes(g.id)||['mid-atlantic','midwest'].includes(g.id)).flatMap(g=>g.resorts.map(r=>[N.includes(g.id)?'northeast':g.id,r.lat,r.lon,r.mid,g.tz]))))"],capture_output=True,text=True,check=True).stdout)
R=pd.DataFrame(J,columns='reg lat lon mid tz'.split()); print(R.groupby('reg').mid.describe().round(0))
B='https://noaa-ghcn-pds.s3.amazonaws.com/'; get=lambda u:urllib.request.urlopen(B+u,timeout=120).read().decode()
s=pd.read_fwf(io.StringIO(get('ghcnd-stations.txt')),colspecs=[(0,11),(12,20),(21,30),(31,37),(38,40),(41,71)],names='id lat lon elev st name'.split()); v=pd.read_csv(io.StringIO(get('ghcnd-inventory.txt')),sep=r'\s+',names='id lat lon el a b'.split()); ok=set(v[(v.el=='SNOW')&(v.b>=2026)&(v.a<=2023)].id); s=s[s.id.isin(ok)&s.id.str.startswith('US')&(s.lon>-98)&(s.elev>-100)]
D=np.hypot((s.lat.values[:,None]-R.lat.values)*69,(s.lon.values[:,None]-R.lon.values)*69*np.cos(np.radians(43))); s['mi']=D.min(1); j=D.argmin(1); s['reg']=R.reg.values[j]; s['tz']=R.tz.values[j]; s['skimid']=R.mid.values[j]/3.28084; s=s[s.mi<=35]; print('near',s.reg.value_counts().to_dict()); s=s.sort_values('elev',ascending=False).groupby('reg').head(320)
def one(i):
    try: d=pd.read_csv(io.StringIO(get(f'csv/by_station/{i}.csv')),low_memory=False); d=d[d.ELEMENT.isin(['SNOW','PRCP'])&(d.DATE>=20240130)&d.Q_FLAG.isna()]; return d[['ID','DATE','ELEMENT','DATA_VALUE','OBS_TIME']]
    except Exception as e: return None
with cf.ThreadPoolExecutor(24) as e: g=pd.concat([x for x in e.map(one,s.id) if x is not None])
g['OBS_TIME']=g.OBS_TIME.astype(str); n=g[(g.ELEMENT=='SNOW')&g.DATE.between(20241101,20260430)].groupby('ID').size(); s=s[s.id.map(n).fillna(0)>=150].sort_values('elev',ascending=False).groupby('reg').head(150).reset_index(drop=True)
s['src']='GHCN'; s.to_csv('points.csv',index=False); g=g[g.ID.isin(s.id)]; g.to_parquet('obs/ghcn.parquet'); print(s.groupby('reg').elev.describe().round(0)); print(g[(g.ELEMENT=='SNOW')].groupby('ID').OBS_TIME.first().value_counts().head(5)); print((g[(g.ELEMENT=='SNOW')].DATA_VALUE>=102).sum(),'days 4in+')
