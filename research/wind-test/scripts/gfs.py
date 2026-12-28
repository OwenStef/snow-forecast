# python3 gfs.py FROM TO : GFS 00z forecasts valid 15Z and 18Z (0.5 deg), days 0-5, wind at every resort point
import sys,urllib3,numpy as np,pandas as pd,eccodes as ec,concurrent.futures as cf
a,b=sys.argv[1:3]; P=pd.read_csv('hzpts.csv'); H=urllib3.PoolManager(maxsize=24,retries=urllib3.Retry(4,backoff_factor=.5,status_forcelist=[500,502,503]))
W={('GUST','surface'):'gust',('UGRD','850 mb'):'u850',('VGRD','850 mb'):'v850',('UGRD','700 mb'):'u700',('VGRD','700 mb'):'v700',('UGRD','925 mb'):'u925',('VGRD','925 mb'):'v925'}
def dec(x):
    h=ec.codes_new_from_message(x); nx,ny=ec.codes_get(h,'Ni'),ec.codes_get(h,'Nj'); v=ec.codes_get_values(h).reshape(ny,nx); ec.codes_release(h); y=(90-P.lat.values)*2; q=(P.lon.values%360)*2; i,j=np.floor(y).astype(int),np.floor(q).astype(int); f,g=y-i,q-j; J=(j+1)%nx
    return (v[i,j]*(1-f)*(1-g)+v[i+1,j]*f*(1-g)+v[i,J]*(1-f)*g+v[i+1,J]*f*g)*2.23694
def job(k):
    d,l=k; h=15+24*l
    for p in('atmos/',''):
        u=f'https://noaa-gfs-bdp-pds.s3.amazonaws.com/gfs.{d:%Y%m%d}/00/{p}gfs.t00z.pgrb2.0p50.f{h:03d}'; r=H.request('GET',u+'.idx')
        if r.status==200: break
    else: return []
    L=[x.split(':') for x in r.data.decode().splitlines()]; s=[int(x[1]) for x in L]; o={}
    for n,x in enumerate(L):
        w=W.get((x[3],x[4]))
        if not w: continue
        for _ in range(4):
            try: o[w]=dec(H.request('GET',u,headers={'Range':f'bytes={s[n]}-{s[n+1]-1}'}).data); break
            except Exception: pass
    return [dict(resort=P.name[i],init=f'{d:%Y-%m-%d}',day=f'{d+pd.Timedelta(days=l):%Y-%m-%d}',lead=l,**{c:o[c][i] for c in o}) for i in range(len(P))]
D=[d for d in pd.date_range(a,b)]
with cf.ThreadPoolExecutor(20) as e: R=[y for x in e.map(job,[(d,l) for d in D for l in range(6)]) for y in x]
R=pd.DataFrame(R); R.to_pickle(f'gfs/{a}.pkl'); print(a,b,len(R),R.day.nunique() if len(R) else 0)
