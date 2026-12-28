# python3 lid.py [flight ...] : lidar flights to 5 m and 50 m squares. The key is added on the way out, so none is in here.
import sys,os,json,urllib.request,subprocess,numpy as np,rasterio
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from threading import Semaphore
# Fixed squares, UTM 11N, covering the published area
X0,Y0,X1,Y1=601000,4862000,610000,4872000; C5=5; two=Semaphore(4); VEG={'2022-02-17','2022-03-17','2022-04-07','2023-11-13'} # plants change little, so four flights are enough
def flights():
    o={}
    for s in ('SNEX_MCS_Lidar','NIVAL_MCS_Lidar'):
        j=json.load(urllib.request.urlopen(f'https://cmr.earthdata.nasa.gov/search/granules.umm_json?short_name={s}&page_size=300'))
        for i in j['items']:
            U=[u['URL'] for u in i['umm']['RelatedUrls'] if u['URL'].startswith('https') and u['URL'].endswith('.tif')]
            o[i['umm']['TemporalExtent']['RangeDateTime']['BeginningDateTime'][:10]]={k:next((u for u in U if f'_{k}_' in u),None) for k in('SD','DTM','CHM')}
    return o
def fetch(u,f):
    with two: r=subprocess.run(['curl','-sSL','--fail','--retry','3','-o',f,u],capture_output=True,text=True)
    if r.returncode: raise SystemExit(f'{f}: {r.stderr[-300:]}')
    if open(f,'rb').read(2) not in(b'II',b'MM'): raise SystemExit(f+' is not a tiff')
def agg(f,over=None,lo=-1e3,hi=1e4):
    # mean, share valid (and share above `over`) on 5 m squares
    nx,ny=(X1-X0)//C5,(Y1-Y0)//C5
    S=np.zeros((ny,nx));N=np.zeros((ny,nx));G=np.zeros((ny,nx))
    with rasterio.open(f) as d:
        assert d.crs.to_epsg()==32611,d.crs
        t=d.transform;res=t.a;nd=d.nodata
        for r in range(0,d.height,2000):
            for c in range(0,d.width,2000):
                w=rasterio.windows.Window(c,r,min(2000,d.width-c),min(2000,d.height-r));a=d.read(1,window=w).astype('f4')
                ok=np.isfinite(a)&(a>lo)&(a<hi)
                if nd is not None: ok&=a!=np.float32(nd)
                xs=t.c+(c+np.arange(w.width)+.5)*res;ys=t.f-(r+np.arange(w.height)+.5)*res
                ix=((xs-X0)//C5).astype(int);iy=((Y1-ys)//C5).astype(int)
                k=(iy[:,None]*nx+ix[None]);ok&=(ix>=0)[None]&(ix<nx)[None]&(iy>=0)[:,None]&(iy<ny)[:,None]
                kk=k[ok];v=a[ok];n=nx*ny
                S+=np.bincount(kk,v,n).reshape(ny,nx);N+=np.bincount(kk,None,n).reshape(ny,nx)
                if over is not None: G+=np.bincount(kk,v>over,n).reshape(ny,nx)
    full=(C5/res)**2
    return np.where(N>0,S/np.maximum(N,1),np.nan).astype('f4'),(N/full).astype('f4'),(G/np.maximum(N,1)).astype('f4')
def one(a):
    d,U=a
    if os.path.exists(f'l/{d}.npz'): return
    P={k:f'tif/{d}_{k}.tif' for k in U if U[k] and (k!='CHM' or d in VEG)}
    for k in P:
        if not os.path.exists(P[k]): fetch(U[k],P[k]+'.part'); os.rename(P[k]+'.part',P[k])
    sd,sv,_=agg(P['SD'],lo=-.5,hi=20); dt,dv,_=agg(P['DTM'],lo=500,hi=4000); ch,cv,hi=agg(P['CHM'],over=2,lo=-5,hi=100) if 'CHM' in P else (np.zeros_like(sd),)*3
    np.savez_compressed(f'l/{d}.npz',sd=sd,sv=sv,dtm=dt,dv=dv,ch=ch,cv=cv,hi=hi)
    for f in P.values(): os.remove(f)
    sd[sv<=0]=np.nan;print(d,'depth mean',round(float(np.nanmean(sd)),2),'valid',round(float((sv>.8).mean()),3),flush=True)
if __name__=='__main__':
    os.makedirs('l',exist_ok=True);os.makedirs('tif',exist_ok=True);F=flights();want=sys.argv[1:] or sorted(F)
    with ThreadPoolExecutor(4) as ex: list(ex.map(one,[(d,F[d]) for d in want]))
