# as-issued forecasts at the stations: python3 run.py MODEL
import omfiles,requests,json,numpy as np,pandas as pd,sys,time,os
from concurrent.futures import ProcessPoolExecutor as P
sys.path.insert(0,'/home/user/pb')
from grids import cells
U='https://openmeteo.s3.us-west-2.amazonaws.com/'; HMAX=96; S=requests.Session()
def req(u,**k):
    for i in range(6):
        try:
            r=S.get(u,timeout=60,**k)
            if r.status_code in(200,206,404): return r
        except Exception: pass
        time.sleep(1+2*i)
    raise RuntimeError(u)
class FS:
    def __init__(s,bs=2<<20): s.bs=bs; s.c={}; s.z=None; s.n=0
    def size(s,path):
        p=path
        if s.z is None:
            r=req(U+p,headers={'Range':'bytes=-262144'}); 
            if r.status_code==404: raise FileNotFoundError(p)
            s.z=int(r.headers['Content-Range'].split('/')[1]); s.tail=r.content; s.t0=s.z-len(r.content)
        return s.z
    def cat_file(s,path,start=None,end=None,**k):
        p=path
        z=s.size(p); start=start or 0; end=z if end is None else min(end,z)
        if start>=s.t0: return s.tail[start-s.t0:end-s.t0]
        o=[]
        for i in range(start//s.bs,(end-1)//s.bs+1):
            if i not in s.c: s.c[i]=req(U+p,headers={'Range':f'bytes={i*s.bs}-{min(z,(i+1)*s.bs)-1}'}).content; s.n+=len(s.c[i])
            o.append(s.c[i][max(0,start-i*s.bs):end-i*s.bs])
        return b''.join(o)
def one(a):
    m,run,Y,X=a; ok=Y>=0
    base=f'data_run/{m}/{run:%Y/%m/%d/%H%M}Z/'; r=req(U+base+'meta.json')
    if r.status_code==404: return None
    vt=pd.to_datetime(json.loads(r.content)['valid_times']).tz_localize(None); hr=((vt-run).total_seconds()/3600).values.astype(int); T=int((hr<=HMAX).sum()); out={}; H0=hr
    for v in('precipitation','temperature_2m'):
        try: f=omfiles.OmFileReader.from_fsspec(FS(),base+v+'.om')
        except FileNotFoundError: return None
        hr=H0 if v[0]=='t' else H0[1:] # rain and snow have no hour 0
        if f.shape[2]!=len(hr): # NBM rain and snow: hourly to 36 h, then every 6 h
            hr=np.r_[1:37,42:265:6]; assert 'nbm' in m and len(hr)==f.shape[2],(m,v,f.shape,len(H0))
        T=int((hr<=HMAX).sum()); cs=f.chunks[1]; nx=f.shape[1]; a=np.full((len(Y),T),np.nan,'f4'); key={}
        for i in np.where(ok)[0]: key.setdefault((int(Y[i]),int(X[i])//cs),[]).append(i)
        for (y,c),l in sorted(key.items()):
            z=f[y:y+1,c*cs:min(nx,(c+1)*cs),0:T][0] if False else np.asarray(f.read_array((slice(y,y+1),slice(c*cs,min(nx,(c+1)*cs)),slice(0,T)))).reshape(-1,T)
            for i in l: a[i]=z[X[i]-c*cs]
        out[v]=a; out[v+'h']=hr[:T]
    return out['precipitationh'],out['precipitation'],out['temperature_2mh'],out['temperature_2m']
def job(a):
    m,day,Y,X=a
    for back in (0,6,12): # a missing 00Z run: the one before it, as the site would have had
        run=pd.Timestamp(day)-pd.Timedelta(hours=12+back)
        try: r=one((m,run,Y,X))
        except Exception as e: print(m,run,repr(e)[:100],flush=True); r=None
        if r is not None and (r[0][-1]>=(40 if 'hrrr' in m else 90)): np.savez(f'fc/{m}_{day}.npz',ph=r[0]-back,p=r[1],th=r[2]-back,t=r[3]); return m,day,back
    return m,day,None
if __name__=='__main__':
    m=sys.argv[1]; days=sys.argv[2:] or [f'{d:%Y%m%d}' for d in pd.date_range('2026-11-21','2026-12-25')]
    p=pd.read_csv('points.csv'); Y,X,E=cells(m,p); np.savez(f'fc/cell_{m}.npz',Y=Y,X=X,E=E); days=[d for d in days if not os.path.exists(f'fc/{m}_{d}.npz')]; t=time.time()
    with P(8) as ex: r=list(ex.map(job,[(m,d,Y,X) for d in days]))
    print(m,'done',len(r),'fallback',[x[1:] for x in r if x[2]],'missing',[x[1] for x in r if x[2] is None],round(time.time()-t),'s',flush=True)
