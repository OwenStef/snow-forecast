import zarr,numpy as np,json,urllib.request,random,datetime as dt
from concurrent.futures import ThreadPoolExecutor as P
g=zarr.open_group("https://data.dynamical.org/noaa/hrrr/analysis/latest.zarr",mode="r")
la=g['latitude'][:];lo=g['longitude'][:];T=g['time'][:]
print('last',np.datetime64(int(T[-1]),'s'))
A="https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/"
J=lambda u:json.load(urllib.request.urlopen(u,timeout=120))
S=[s for s in J(A+"stations?stationTriplets=*:*:SNTL&activeOnly=true") if s['stateCode'] in('ID','MT','WY','UT','CO','WA','OR','CA','NV','NM') and s['beginDate']<'2013']
random.seed(1); pick=[s for s in S if s['stationTriplet'].startswith('637:')]
for st in sorted({s['stateCode'] for s in S}):
    pick+=random.sample([s for s in S if s['stateCode']==st and s not in pick],3)
def one(s):
    try:
        k=((la-s['latitude'])**2+((lo-s['longitude'])*np.cos(np.radians(s['latitude'])))**2);i,j=np.unravel_index(k.argmin(),la.shape)
        d=J(A+f"data?stationTriplets={s['stationTriplet']}&elements=PREC,TAVG,WTEQ&duration=DAILY&beginDate=2014-11-01&endDate=2026-04-02")[0]['data']
        D={x['stationElement']['elementCode']:{v['date']:v.get('value') for v in x['values']} for x in d}
        out=[]
        for y in range(2014,2026):
            a=int(dt.datetime(y,11,1,8,tzinfo=dt.timezone.utc).timestamp());b=int(dt.datetime(y+1,4,1,8,tzinfo=dt.timezone.utc).timestamp())
            i0,i1=np.searchsorted(T,[a,b])
            p=g['precipitation_surface'][i0:i1,i,j]*3600/25.4;t=g['temperature_2m'][i0:i1,i,j]
            q=D['PREC'];p0,p1=q.get(f'{y}-11-01'),q.get(f'{y+1}-04-01')
            tv=[(np.nanmean(t[24*n:24*n+24])*1.8+32,D.get('TAVG',{}).get(str(dt.date(y,11,1)+dt.timedelta(n)))) for n in range(151)]
            tb=[h-o for h,o in tv if o is not None and h==h and abs(o)<100]
            out.append((y+1,float(np.isnan(p).mean()),float(np.nansum(p)/(1-np.isnan(p).mean())) if np.isnan(p).mean()<1 else None,(p1-p0) if None not in(p0,p1) else None,float(np.mean(tb)) if len(tb)>90 else None))
        return s['stationTriplet'],s['name'],s['elevation'],out
    except Exception as e: return s['stationTriplet'],s['name'],s['elevation'],repr(e)
with P(8) as ex: R=list(ex.map(one,pick))
json.dump(R,open('/tmp/hr/r.json','w'))
