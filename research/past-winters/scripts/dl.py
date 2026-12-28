# past forecasts at the stations: python3 dl.py hres|ens|mean|gfs|gefs|nbm [first last]. One small file per run in fc/
import sys,os,time,json,requests,numcodecs,numpy as np,pandas as pd,datetime as dt
from concurrent.futures import ThreadPoolExecutor as T, ProcessPoolExecutor as P
p=pd.read_csv('points.csv'); LA,LO=p.lat.values,p.lon.values; N=len(p)
RUNS=[dt.date(y,11,1)+dt.timedelta(i) for y in(2020,2021,2022) for i in range(0,181,2)]
STEP=list(range(6,181,6)) # water is kept in 6-hour pieces ending at STEP[1:]
YI=np.rint((LA+90)*4).astype(int); XI=np.rint(LO%360*4).astype(int)%1440
W='https://storage.googleapis.com/weatherbench2/datasets/'
S=requests.Session(); S.mount('https://',requests.adapters.HTTPAdapter(pool_maxsize=16))
def req(u,a=None,b=None):
    for i in range(9):
        try:
            r=S.get(u,headers={} if a is None else {'Range':f'bytes={a}-{b}'},timeout=120)
            if r.status_code in(200,206): return r.content
            if r.status_code==404: return None
        except requests.RequestException: pass
        time.sleep((1+2*i)*(4 if 'ecmwf-forecasts' in u else 1))
    raise RuntimeError(u)
def zz(u,shape):
    c=req(u)
    if c is None: return None
    a=np.frombuffer(numcodecs.Blosc().decode(c),'f4').reshape(shape); return a[...,YI,XI]
T0=dt.date(2016,1,1); T18=dt.date(2018,1,1)
def dec(b):
    import eccodes
    h=eccodes.codes_new_from_message(b); v=eccodes.codes_get_values(h); g=[eccodes.codes_get(h,k,ktype=float) for k in('Ni','Nj','latitudeOfFirstGridPointInDegrees','longitudeOfFirstGridPointInDegrees','iDirectionIncrementInDegrees')] if eccodes.codes_get(h,'gridType')=='regular_ll' else None; m=eccodes.codes_get(h,'missingValue'); eccodes.codes_release(h); return np.where(v==m,np.nan,v),g
def pieces(f,threads=None): # 6-hour water, mm, from a function that gives the running total at an hour
    with T(8 if threads is None else threads) as ex: r=list(ex.map(f,STEP))
    if sum(x is None for x in r)>4: return None
    r=np.stack([np.full(N,np.nan,'f4') if x is None else x for x in r])*1000; return dict(p=np.diff(r,axis=0))
def hres(d): # WeatherBench 2, then ECMWF open data from January 18, 2023
    if d<dt.date(2023,1,1): return pieces(lambda e:zz(f'{W}hres/2016-2022-0012-1440x721.zarr/total_precipitation/{(d-T0).days*2}.{e//6}.0.0',(721,1440)))
    def f(e):
        u=f'https://ecmwf-forecasts.s3.eu-central-1.amazonaws.com/{d:%Y%m%d}/00z/0p4-beta/oper/{d:%Y%m%d}000000-{e}h-oper-fc'; x=req(u+'.index')
        if x is None: return None
        j=next(json.loads(l) for l in x.decode().splitlines() if '"tp"' in l); v,g=dec(req(u+'.grib2',j['_offset'],j['_offset']+j['_length']-1)); v=v.reshape(int(g[1]),int(g[0])); return v[np.rint((g[2]-LA)/g[4]).astype(int),np.rint((LO-g[3])%360/g[4]).astype(int)%int(g[0])]
    return pieces(f,2)
mean=lambda d:pieces(lambda e:zz(f'{W}ifs_ens/2018-2022-1440x721_mean.zarr/total_precipitation/{(d-T18).days*2}.{e//6}.0.0',(721,1440))) if d<dt.date(2023,1,1) else None
def ens(d): # every ECMWF run, 24-hour water ending at hours 54, 60 (day 2), 126 and 132 (day 5)
    k=(d-T0).days*2; B=f'{W}ifs_ens/2016-2024-1440x721.zarr/'; g=lambda v,e:zz(f'{B}{v}/{k}.0.{e//6}.0.0',(50,721,1440))
    def one(e):
        x=g('total_precipitation_24hr',e)
        if x is None:
            a,b=g('total_precipitation',e-24),g('total_precipitation',e); x=None if a is None or b is None else b-a
        return np.full((50,N),np.nan,'f4') if x is None else x*1000
    with T(4) as ex: o=np.stack(list(ex.map(one,(54,60,126,132))))
    return dict(p=o) if np.isfinite(o).any() else None
def dyn(b,q):
    import icechunk,zarr
    return zarr.open_group(icechunk.Repository.open(icechunk.s3_storage(bucket=b,prefix=q,region='us-west-2',anonymous=True)).readonly_session('main').store,mode='r')
G={}
def icex(d,which):
    if which not in G:
        z=dyn(*{'gfs':('dynamical-noaa-gfs','noaa-gfs-forecast/v0.2.7.icechunk/'),'gefs':('dynamical-noaa-gefs','noaa-gefs-forecast-35-day/v0.2.0.icechunk/')}[which]); G[which]=(z,z['init_time'][:],z['lead_time'][:]/3600,z['latitude'][:],z['longitude'][:])
    z,it,lt,la,lo=G[which]; s=int(dt.datetime(d.year,d.month,d.day,tzinfo=dt.timezone.utc).timestamp()); k=np.where(it==s)[0]
    if not len(k): return None
    k=int(k[0]); y=np.rint((la[0]-LA)*4).astype(int); x=np.rint((LO-lo[0])*4).astype(int)%1440; n=int(np.searchsorted(lt,180))+1; h=lt[:n]
    cy,cx=(121,121) if which=='gfs' else (17,16); key=y//cy*10000+x//cx; o={}
    for name,v in(('p','precipitation_surface'),('t','temperature_2m')):
        a=z[v]; out=np.full(((31,) if which=='gefs' else ())+(n,N),np.nan,'f4')
        def one(c):
            i=np.where(key==c)[0]; Y,X=c//10000*cy,c%10000*cx; w=a[k,:,:n,Y:Y+cy,X:X+cx] if which=='gefs' else a[k,:n,Y:Y+cy,X:X+cx]; out[...,i]=w[...,y[i]-Y,x[i]-X]
        with T(12) as ex: list(ex.map(one,np.unique(key)))
        o[name]=out
    dh=np.diff(h,prepend=0)[:,None]; r=np.nan_to_num(o['p'])*dh*3600; six=lambda q:np.stack([q[...,(h>e-6)&(h<=e),:].sum(-2) for e in range(12,181,6)],-2); tt=np.stack([(o['t'][...,(h>=e-6)&(h<=e),:]).mean(-2) for e in range(12,181,6)],-2)
    bad=np.isnan(o['p'][...,1:,:]).any(-2,keepdims=True); return dict(p=np.where(bad,np.nan,six(r)).astype('f4'),t=tt.astype('f4')) # 6-hour water (mm) and mean temperature (C), hours 6 to 180
gfs=lambda d:icex(d,'gfs')
gefs=lambda d:icex(d,'gefs')
NI=None
def nbmgrid():
    lcc=lambda lat,lon:(lambda n,t,F:(6371200*F/t(lat)**n*np.sin(n*np.radians(lon+95)),-6371200*F/t(lat)**n*np.cos(n*np.radians(lon+95))))(np.sin(np.radians(25)),lambda a:np.tan(np.pi/4+np.radians(a)/2),np.cos(np.radians(25))*np.tan(np.pi/4+np.radians(12.5))**np.sin(np.radians(25))/np.sin(np.radians(25)))
    x,y=lcc(LA,LO); a,b=lcc(np.array([19.228976]),np.array([-126.276563])); X=np.rint((x-a)/2539.703).astype(int); Y=np.rint((y-b)/2539.703).astype(int); ok=(X>=0)&(X<2345)&(Y>=0)&(Y<1597); return np.where(ok,Y*2345+X,-1)
def nbm(d): # 6-hour water, hours 6 to 180, on the lower 48 grid. NBM stores every other row backwards (scanning mode 80)
    global NI
    if NI is None: NI=nbmgrid()
    B=f'https://noaa-nbm-grib2-pds.s3.amazonaws.com/blend.{d:%Y%m%d}/00/core/blend.t00z.core.f'
    def one(e):
        u=f'{B}{e:03d}.co.grib2'; x=req(u+'.idx')
        if x is None: return None
        x=x.decode().splitlines(); i=[i for i,l in enumerate(x) if f':APCP:surface:{e-6}-{e} hour acc fcst:' in l and 'prob' not in l]
        if not i: return None
        return req(u,int(x[i[0]].split(':')[1]),int(x[i[0]+1].split(':')[1])-1)
    with T(8) as ex: r=list(ex.map(one,range(12,181,6)))
    o=[]
    for b in r:
        if b is None: o.append(np.full(N,np.nan)); continue
        v,_=dec(b); assert v.size==2345*1597,v.size; v=v.reshape(1597,2345).copy(); v[1::2]=v[1::2,::-1]; v=v.ravel(); o.append(np.where(NI>=0,v[np.maximum(NI,0)],np.nan))
    o=np.stack(o).astype('f4'); return dict(p=o) if np.isfinite(o).any() else None
def job(a):
    w,d=a; f=f'fc/{w}_{d:%Y%m%d}.npz'
    if os.path.exists(f): return
    try: r=globals()[w](d)
    except Exception as e: return f'{f} {e!r}'[:200]
    if r is None: return f'{f} missing'
    np.savez_compressed(f+'.tmp.npz',**{k:np.asarray(v,'f4') for k,v in r.items()}); os.rename(f+'.tmp.npz',f)
if __name__=='__main__':
    w=sys.argv[1]; R=RUNS[::2] if w=='ens' else RUNS
    if len(sys.argv)>3: R=R[int(sys.argv[2]):int(sys.argv[3])]
    t=time.time(); n={'ens':3,'gefs':2,'nbm':3,'hres':1,'mean':3,'gfs':2}[w]
    with P(n) as ex: bad=[x for x in ex.map(job,[(w,d) for d in R]) if x]
    print(w,len(R),'runs',round(time.time()-t),'s; problems',len(bad),bad[:4])
