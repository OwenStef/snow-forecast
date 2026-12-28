import urllib.request,pandas as pd,numpy as np,json,io,sys
from concurrent.futures import ThreadPoolExecutor as T, ProcessPoolExecutor as P
B='https://noaa-ghcnh-pds.s3.amazonaws.com/'
k=json.load(open('hh_keys.json')); g=json.load(open('places.json')); pl=pd.DataFrame([dict(region=r['id'],place=x['id'],lat=x['lat'],lon=x['lon'],mid=x['mid']*.3048) for r in g if r['abroad'] for x in r['resorts']])
c=[x for x in k if x.split('GHCNh_')[1][:2] in ('IT','NO','SW','JA','SP','SZ','AU','FR','GM','SI','AN')]
def body(a):
    x,i=a
    for _ in range(4):
        try:
            r=urllib.request.urlopen(B+x,timeout=60).read().decode(errors='replace'); break
        except Exception as e: err=e
    else: return None
    h=r[:r.index('\n')].split('|'); use=['DATE','temperature']+[z for z in h if z.startswith('precipitation') and not z.endswith(('Station_ID','Source_Code'))]+[z for z in h if z.startswith('snow_depth') and not z.endswith(('Station_ID','Source_Code'))]
    d=pd.read_csv(io.StringIO(r),sep='|',usecols=use,dtype=str,on_bad_lines='skip'); d=d[d.DATE>='2026-09-22']; d.insert(0,'id',i); return d
if __name__=='__main__':
    s=pd.DataFrame({'key':c}); s['id']=s.key.str.extract('GHCNh_(.{11})_')[0]; L=pd.read_csv('obs/hh_list.csv',dtype=str)[['GHCN_ID','LATITUDE','LONGITUDE','ELEVATION','NAME']]; L.columns=['id','lat','lon','elev','name']; L[['lat','lon','elev']]=L[['lat','lon','elev']].astype(float); s=s.merge(L,on='id')
    ll=lambda a,b:np.stack([np.cos(np.radians(a))*np.cos(np.radians(b)),np.cos(np.radians(a))*np.sin(np.radians(b)),np.sin(np.radians(a))],-1)
    D=6371*np.arccos(np.clip(ll(s.lat,s.lon)@ll(pl.lat,pl.lon).T,-1,1)); j=D.argmin(1); s['km']=D.min(1); s['region']=pl.region.values[j]; s['place']=pl.place.values[j]
    s=s[(s.km<=80)&s.elev.notna()]; print(len(s),s.region.value_counts().to_dict(),flush=True)
    with P(4) as ex: d=[z for z in ex.map(body,list(zip(s.key,s.id)),chunksize=4) if z is not None and len(z)]
    d=pd.concat(d); d.to_parquet('obs/ghcnh.parquet'); s.to_parquet('obs/ghcnh_st.parquet'); d['region']=d.id.map(s.set_index('id').region); d['cc']=d.id.str[:2]
    pc=[z for z in d if z.startswith('precipitation') and 'Code' not in z and 'Type' not in z]+['snow_depth']; print(d.groupby(['region','cc'])[pc].agg(lambda v:v.notna().sum()).to_string()); print(d[[z for z in d if z.startswith('precip')]].dropna(how='all').head(5).to_string())
