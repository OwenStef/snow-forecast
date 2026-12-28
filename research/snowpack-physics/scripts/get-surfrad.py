# Our cloud formula, and HRRR, against longwave measured by NOAA SURFRAD at three western stations, Dec-May
import urllib.request,numpy as np,datetime as dt,json,zarr,icechunk,warnings
from concurrent.futures import ThreadPoolExecutor as P
warnings.simplefilter('ignore')
B='https://gml.noaa.gov/aftp/data/radiation/surfrad/'
S={'tbl':('Boulder_CO',40.125,-105.237),'fpk':('Fort_Peck_MT',48.308,-105.102),'dra':('Desert_Rock_NV',36.624,-116.019)}
def day(q):
    s,d=q
    try:x=urllib.request.urlopen(f"{B}{S[s][0]}/{d.year}/{s}{d:%y%j}.dat",timeout=60).read().decode().split('\n')[2:]
    except Exception as e:return q,str(e)
    a=np.array([l.split() for l in x if l.strip()],float);v=a[:,8::2] # value columns after zenith
    h=a[:,4];out=np.full((24,4),np.nan)
    c=[16,38,40,8]
    for i in range(24):
        m=(h==i)&(a[:,5]>=0);u=[np.where((a[m,j+1]==0)&(a[m,j]>-999),a[m,j],np.nan) for j in c]
        if m.sum()>30:out[i]=[np.nanmean(z) for z in u]
    return q,out
D=[dt.date(2024,12,1)+dt.timedelta(i) for i in range(0,182,2)]
with P(8) as ex:R=dict(ex.map(day,[(s,d) for s in S for d in D]))
bad=[v for v in R.values() if isinstance(v,str)];print('bad',len(bad),bad[:2])
r=icechunk.Repository.open(icechunk.s3_storage(bucket="dynamical-noaa-hrrr",prefix="noaa-hrrr-analysis/v0.2.0.icechunk",region="us-west-2",anonymous=True))
g=zarr.open_group(r.readonly_session("main").store,mode="r");la=g['latitude'][:];lo=g['longitude'][:];T=g['time'][:]
es=lambda t:6.1078*np.exp(17.08*t/(234.2+t));out=[]
for s,(n,a,o) in S.items():
    i,j=np.unravel_index(((la-a)**2+((lo-o)*.75)**2).argmin(),la.shape)
    i0=np.searchsorted(T,int(dt.datetime(2024,12,1,tzinfo=dt.timezone.utc).timestamp()));sl=slice(i0,i0+182*24)
    H={k:g[v][sl,i,j] for k,v in dict(lw='downward_long_wave_radiation_flux_surface',cc='total_cloud_cover_atmosphere',ta='temperature_2m').items()}
    for d in D:
        x=R[(s,d)]
        if isinstance(x,str):continue
        k=(d-D[0]).days*24
        for h in range(24):
            if np.isfinite(x[h,:3]).all():out.append((list(S).index(s),d.month,h,*x[h,:3],H['lw'][k+h],H['cc'][k+h],H['ta'][k+h],k+h))
A=np.array(out,float);np.save('sr.npy',A);print(A.shape,A[:2])
