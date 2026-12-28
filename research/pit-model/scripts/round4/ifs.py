import json,sys,os,threading,time,calendar,numpy as np
from concurrent.futures import ThreadPoolExecutor
import omfiles,fsspec
B="openmeteo/data/ecmwf_ifs/"; loc=threading.local(); N=1280
lat=np.degrees(np.arcsin(np.polynomial.legendre.leggauss(2*N)[0]))[::-1]; cnt=np.array([4*min(i,2*N-1-i)+20 for i in range(2*N)]); off=np.concatenate([[0],np.cumsum(cnt)])
assert off[-1]==6599680
def idx(la,lo):
    i=int(np.argmin(abs(lat-la))); n=cnt[i]; j=int(round((lo%360)/360*n))%n; return int(off[i]+j)
rd={};lk=threading.Lock()
def fs():
    return fsspec.filesystem("s3",anon=True,client_kwargs={"region_name":"us-west-2"},config_kwargs={"max_pool_connections":64})
F=fs()
def reader(p):
    with lk:
        L=rd.setdefault(p,[None,threading.Lock()])
    with L[1]:
        if L[0] is None:
            L[0]=omfiles.OmFileReader.from_fsspec(F,B+p)
    return L[0]
V=['temperature_2m','dew_point_2m','precipitation','shortwave_radiation','direct_radiation','cloud_cover','wind_u_component_10m','wind_v_component_10m','snowfall_water_equivalent']
H=3600
def ep(s): return calendar.timegm(time.strptime(s,'%Y-%m-%d'))//H
def series(v,ix,a,b): # hours since epoch [a,b)
    out=np.full(b-a,np.nan,'f4'); jobs=[]
    y=time.gmtime(a*H).tm_year
    if v!='cloud_cover':
        while True:
            s=ep(f'{y}-01-01'); e=ep(f'{y+1}-01-01')
            if y>2022 or s>=b: break
            q,r=max(a,s),min(b,e)
            if r>q: jobs.append((f'{v}/year_{y}.om',q-s,r-s,q-a)); 
            y+=1
        a2=max(a,ep('2023-01-01'))
    else: a2=a
    if a2<b:
        for c in range(a2//504,(b-1)//504+1):
            q,r=max(a2,c*504),min(b,c*504+504); jobs.append((f'{v}/chunk_{c}.om',q-c*504,r-c*504,q-a))
    for p,q,r,o in jobs:
        for k in range(4):
            try: x=reader(p)[(slice(0,1),slice(ix,ix+1),slice(q,r))].ravel(); out[o:o+len(x)]=x; break
            except Exception as e:
                if k==3: print('fail',p,repr(e)[:100],flush=True)
                time.sleep(.5*(k+1))
    return out
if __name__=='__main__':
    src,dst=sys.argv[1:3]; P=json.load(open(src)); hs=omfiles.OmFileReader.from_fsspec(F,B+'static/HSURF.om')
    os.makedirs(dst,exist_ok=True); D=[]
    keys={}
    for p in P: keys.setdefault((idx(p['lat'],p['lon']),p['y']),[]).append(p)
    todo=[k for k in keys if not os.path.exists(f'{dst}/{k[0]}_{k[1]}.npz')]; print(len(keys),len(todo),flush=True); t0=time.time()
    def one(k):
        ix,y=k; a=ep(f'{y}-10-01'); b=ep(f'{y+1}-04-30')
        x={v:series(v,ix,a,b) for v in V}; x['elev']=float(hs[(slice(0,1),slice(ix,ix+1))].ravel()[0]); x['t0']=a
        np.savez(f'{dst}/{ix}_{y}.npz',**x); return x
    with ThreadPoolExecutor(32) as ex: list(ex.map(one,todo))
    print('s',time.time()-t0)
    e=[(float(np.load(f'{dst}/{k[0]}_{k[1]}.npz')['elev']),p['el']) for k,ps in keys.items() for p in ps]; e=np.array(e)
    print('grid vs pit elevation r',np.corrcoef(e.T)[0,1],'mean diff',(e[:,1]-e[:,0]).mean())
    bad={v:sum(np.isnan(np.load(f'{dst}/{k[0]}_{k[1]}.npz')[v]).mean()>.001 for k in keys) for v in V}; print('nan series',bad)
