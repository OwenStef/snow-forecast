import pandas as pd,numpy as np,json,io,gzip
from concurrent.futures import ProcessPoolExecutor as P
g=json.load(open('places.json')); pl=pd.DataFrame([dict(region=r['id'],west=r['west'],tz=r['tz'],place=x['id'],lat=x['lat'],lon=x['lon'],base=x['base']*.3048,mid=x['mid']*.3048,summit=x['summit']*.3048) for r in g for x in r['resorts']])
st=pd.read_fwf('/tmp/st.txt',colspecs=[(0,11),(12,20),(21,30),(31,37),(41,71)],names=['id','lat','lon','elev','name'],header=None); st=st[st.elev>-900]
ll=lambda a,b:np.stack([np.cos(np.radians(a))*np.cos(np.radians(b)),np.cos(np.radians(a))*np.sin(np.radians(b)),np.sin(np.radians(a))],-1)
D=6371*np.arccos(np.clip(ll(st.lat,st.lon)@ll(pl.lat,pl.lon).T,-1,1)); j=D.argmin(1); st['km']=D.min(1); st['region']=pl.region.values[j]; st['place']=pl.place.values[j]; st['west']=pl.west.values[j]; st['tz']=pl.tz.values[j]
R={'US':30,'CA':80}; st=st[st.km<=st.id.str[:2].map(R).fillna(120)]
ids=set(st.id); 
def rd(y):
    o=[]
    for c in pd.read_csv(f'raw/{y}.csv.gz',header=None,names=['id','date','el','v','m','q','s','t'],usecols=['id','date','el','v','q','t'],dtype={'q':str,'t':str,'el':str},chunksize=4000000):
        c=c[c.el.isin(['PRCP','SNOW','SNWD','TAVG','TMAX','TMIN'])&c.id.isin(ids)&c.q.isna()]; c=c[(c.date%10000>=915)|(c.date%10000<=515)]; o.append(c)
    return pd.concat(o)
if __name__=='__main__':
    with P(3) as ex: d=pd.concat(ex.map(rd,[2024,2025,2026]))
    d['date']=pd.to_datetime(d.date.astype(str)); d.drop(columns='q').to_parquet('obs/ghcn.parquet'); st.to_parquet('obs/ghcn_st.parquet')
    a=d[(d.date>='2026-09-25')].groupby(['id','el']).size().unstack(fill_value=0); a=st.merge(a,left_on='id',right_index=True); a['cc']=a.id.str[:2]
    for e in ['PRCP','SNOW','SNWD']: a[e+'_n']=a[e]>=50
    print(a.groupby(['region','cc'])[['PRCP_n','SNOW_n','SNWD_n']].sum().to_string()); print(d.date.max(), d[d.date>='2026-12-01'].groupby('date').size().tail(12))
