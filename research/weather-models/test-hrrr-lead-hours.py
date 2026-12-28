import icechunk,zarr,numpy as np,time,json,urllib.request,datetime as dt,sys,warnings
from concurrent.futures import ThreadPoolExecutor as P
warnings.simplefilter('ignore')
Y=int(sys.argv[1])
r=icechunk.Repository.open(icechunk.s3_storage(bucket="dynamical-noaa-hrrr",prefix='noaa-hrrr-forecast-48-hour/v0.1.0.icechunk',region="us-west-2",anonymous=True))
g=zarr.open_group(r.readonly_session("main").store,mode="r")
h=zarr.open_group("https://data.dynamical.org/noaa/hrrr/analysis/latest.zarr",mode="r")
la=h['latitude'][:];lo=h['longitude'][:];it=g['init_time'][:];a=g['precipitation_surface']
A="https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/"
J=lambda u:json.load(urllib.request.urlopen(u,timeout=120))
S=[s for s in J(A+"stations?stationTriplets=*:*:SNTL&activeOnly=true") if s['stateCode'] in('ID','MT','WY','UT','CO','WA','OR','CA','NV','NM') and s['beginDate']<'2013']
def ij(la0,lo0): return np.unravel_index(((la-la0)**2+((lo-lo0)*.73)**2).argmin(),la.shape)
tiles={tuple(int(v) for v in(ij(*c)[0]//265,ij(*c)[1]//300)):n for n,c in {'ID':(43.93,-115.67),'ID+UT':(40.6,-111.6),'CO':(39.6,-106.2),'WA':(47.4,-121.4)}.items()}
st={}
for s in S:
    i,j=ij(s['latitude'],s['longitude']);k=(int(i)//265,int(j)//300)
    if k in tiles: st.setdefault(k,[]).append((s,int(i),int(j)))
i0,i1=np.searchsorted(it,[dt.datetime(y,m,1,6,tzinfo=dt.timezone.utc).timestamp() for y,m in((Y-1,12),(Y,3))])
def rd(q):
    n,k=q;ii=[x[1]-k[0]*265 for x in st[k]];jj=[x[2]-k[1]*300 for x in st[k]]
    for _ in range(3):
        try: v=a[n,:19,k[0]*265:(k[0]+1)*265,k[1]*300:(k[1]+1)*300];break
        except Exception as e: v=None
    if v is None:return n,k,None
    v=v[:,ii,jj]*3600/25.4
    return n,k,np.stack([v[1:2].sum(0)*6,v[1:7].sum(0),v[7:13].sum(0),v[13:19].sum(0)])
t0=time.time();O={k:[] for k in st}
with P(24) as ex:
    for n,k,v in ex.map(rd,[(n,k) for n in range(i0,i1) for k in st]):
        if v is not None:O[k].append(v)
out=[]
for k in st:
    M=np.array(O[k]);miss=np.isnan(M).any(1).mean(0);tot=np.nanmean(M,0)*(i1-i0)
    for m,(s,i,j) in enumerate(st[k]):
        d=J(A+f"data?stationTriplets={s['stationTriplet']}&elements=PREC&duration=DAILY&beginDate={Y-1}-12-01&endDate={Y}-03-01"); d=(d[0].get("data") if d else None) or [{"values":[]}]
        v={x['date']:x.get('value') for x in d[0]['values']};p0,p1=v.get(f'{Y-1}-12-01'),v.get(f'{Y}-03-01')
        if None in(p0,p1) or p1-p0<3 or miss[m]>.1:continue
        out.append((Y,tiles[k],s['stationTriplet'],s['elevation'],p1-p0,*map(float,tot[:,m])))
json.dump(out,open(f'/tmp/hr/g{Y}.json','w'))
print(Y,i1-i0,'sec',round(time.time()-t0))
for t in list(tiles.values())+['']:
    x=np.array([o[4:] for o in out if o[1]==t or not t])
    if len(x):
        q=x[:,1:]/x[:,:1];print(Y,t or 'ALL',len(x),'median ratio lead1h*6,1-6,7-12,13-18:',np.median(q,0).round(2),'within20%',(abs(q-1)<=.2).mean(0).round(2))
m=[o for o in out if o[2].startswith('637:')];print(m)
