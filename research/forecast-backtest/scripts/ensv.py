# every run of the ECMWF and GFS ensembles at the western snow pillows: water for station day 2 and day 5
import json,re,sys,time,numpy as np,pandas as pd,requests,eccodes,os
from concurrent.futures import ProcessPoolExecutor as P, ThreadPoolExecutor as T
p=pd.read_csv('points.csv'); from lib import p as PP; p=p[(PP.g=='west-valley')&(p.src=='GHCN')]; LA,LO=p.lat.values,p.lon.values; S=requests.Session()
def req(u,a=None,b=None):
    for i in range(6):
        try:
            r=S.get(u,headers={} if a is None else {'Range':f'bytes={a}-{b}'},timeout=60)
            if r.status_code in (200,206): return r.content
            if r.status_code==404: raise FileNotFoundError(u)
        except requests.RequestException: pass
        time.sleep(1+2*i)
    raise RuntimeError(u)
def dec(b):
    h=eccodes.codes_new_from_message(b); ni,nj,la,lo=[eccodes.codes_get(h,k) for k in('Ni','Nj','latitudeOfFirstGridPointInDegrees','longitudeOfFirstGridPointInDegrees')]; v=eccodes.codes_get_values(h).reshape(nj,ni); eccodes.codes_release(h)
    return v[np.rint((la-LA)*4).astype(int),np.rint((LO-lo)%360*4).astype(int)%ni]
def ec(d,L):
    o=[]
    for s in (15+24*(L-1),39+24*(L-1)):
        u=f'https://storage.googleapis.com/ecmwf-open-data/{d}/00z/ifs/0p25/enfo/{d}000000-{s}h-enfo-ef'; m={}
        for l in req(u+'.index').decode().splitlines():
            if '"tp"' in l: j=json.loads(l); m[int(j.get('number',0))]=(j['_offset'],j['_length'])
        with T(8) as ex: o.append(dict(zip(m,ex.map(lambda k:dec(req(u+'.grib2',m[k][0],m[k][0]+m[k][1]-1)),m))))
    k=sorted(set(o[0])&set(o[1])); return np.stack([(o[1][i]-o[0][i])*1000 for i in k])
def gf(d,L):
    def one(n):
        t=0
        for s in (18,24,30,36):
            s+=24*(L-1); u=f"https://noaa-gefs-pds.s3.amazonaws.com/gefs.{d}/00/atmos/pgrb2sp25/{'gec00' if n==0 else f'gep{n:02d}'}.t00z.pgrb2s.0p25.f{s:03d}"; x=req(u+'.idx').decode().splitlines(); i=next(i for i,l in enumerate(x) if ':APCP:' in l); assert f'{s-6}-{s} hour acc' in x[i],x[i]
            a=int(x[i].split(':')[1]); b=int(x[i+1].split(':')[1])-1 if i+1<len(x) else ''; t=t+dec(req(u,a,b))
        return t
    with T(8) as ex: return np.stack(list(ex.map(one,range(31))))
def job(a):
    d,L,w=a; f=f'ensv/{w}_{d}_{L}.npy'
    if os.path.exists(f): return f
    try: x=(ec if w=='ec' else gf)(d,L); np.save(f,x.astype('f4')); return f,x.shape,round(float(x.mean()),2)
    except Exception as e: return f,repr(e)[:120]
if __name__=='__main__':
    # argv: start end step leads
    ds=[f'{d:%Y%m%d}' for d in pd.date_range(sys.argv[1],sys.argv[2],freq=sys.argv[3]+'D')]; J=[(d,int(L),w) for d in ds for L in sys.argv[4].split(',') for w in ('ec','gf')]; t=time.time(); bad=0
    with P(6) as ex:
        for r in ex.map(job,J):
            if isinstance(r,tuple) and isinstance(r[1],str): bad+=1; print(r,flush=True)
    print('done',len(J),'failed',bad,round(time.time()-t),flush=True)
