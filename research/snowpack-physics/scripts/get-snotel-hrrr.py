import icechunk,zarr,numpy as np,json,urllib.request,datetime as dt,re,random,warnings,time
from concurrent.futures import ThreadPoolExecutor as P
warnings.simplefilter('ignore')
x=urllib.request.urlopen("https://dynamical-noaa-hrrr.s3.us-west-2.amazonaws.com/?list-type=2&delimiter=/&prefix=noaa-hrrr-analysis/").read().decode()
pre=[p for p in re.findall(r'<Prefix>([^<]+/v?[^<]+/)</Prefix>',x) if 'internal' not in p];print(pre)
r=icechunk.Repository.open(icechunk.s3_storage(bucket="dynamical-noaa-hrrr",prefix=pre[-1].rstrip('/'),region="us-west-2",anonymous=True))
g=zarr.open_group(r.readonly_session("main").store,mode="r")
la=g['latitude'][:];lo=g['longitude'][:];T=g['time'][:];print(len(T),np.datetime64(int(T[-1]),'s'))
A="https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/"
J=lambda u:json.load(urllib.request.urlopen(u,timeout=120))
S=[s for s in J(A+"stations?stationTriplets=*:*:SNTL&activeOnly=true") if s['stateCode'] in('ID','MT','WY','UT','CO','WA','OR','CA','NV','NM') and s['beginDate']<'2013']
random.seed(7);pick=[s for s in S if s['stationTriplet'].startswith('637:')]
for st,n in dict(ID=2,MT=3,WY=3,UT=3,CO=4,WA=2,OR=2,CA=3,NV=1).items(): pick+=random.sample([s for s in S if s['stateCode']==st and s not in pick],n)
V=dict(ta='temperature_2m',td='dew_point_temperature_2m',rh='relative_humidity_2m',sw='downward_short_wave_radiation_flux_surface',lw='downward_long_wave_radiation_flux_surface',cc='total_cloud_cover_atmosphere',u='wind_u_10m',v='wind_v_10m')
def rd(q):
    k,y,v,i,j=q;a=int(dt.datetime(y,10,1,8,tzinfo=dt.timezone.utc).timestamp());b=int(dt.datetime(y+1,6,1,8,tzinfo=dt.timezone.utc).timestamp())
    i0,i1=np.searchsorted(T,[a,b]);
    for t in range(4):
        try:return k,y,v,g[V[v]][i0:i1,i,j],int(T[i0])
        except Exception as e:time.sleep(2);er=e
    raise er
out={};jobs=[]
for s in pick:
    i,j=np.unravel_index(((la-s['latitude'])**2+((lo-s['longitude'])*.74)**2).argmin(),la.shape);k=s['stationTriplet']
    d=J(A+f"data?stationTriplets={k}&elements=PREC,WTEQ,SNWD,TAVG&duration=DAILY&beginDate=2022-10-01&endDate=2026-06-02")
    if not d:continue
    out[k]=dict(name=s['name'],lat=s['latitude'],lon=s['longitude'],elev=s['elevation']/3.28084,days={x['stationElement']['elementCode']:{v['date']:v.get('value') for v in x['values']} for x in d[0]['data']},wx={})
    jobs+=[(k,y,v,i,j) for y in(2023,2024,2025) for v in V]
t0=time.time()
with P(24) as ex:
    for k,y,v,a,t in ex.map(rd,jobs):
        w=out[k]['wx'].setdefault(str(y),{'t0':t});w[v]=[None if x!=x else round(float(x),2) for x in a]
json.dump(out,open('d.json','w'));print(len(out),'sites',round(time.time()-t0),'s')
