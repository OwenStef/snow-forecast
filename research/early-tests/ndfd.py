import re,os,sys,time,numpy as np,pandas as pd,eccodes as ec,calendar
from concurrent.futures import ProcessPoolExecutor
from pyproj import Transformer
from omr import _s
P=pd.read_pickle('P.pkl'); N='https://noaa-ndfd-pds.s3.amazonaws.com/'
def near(h,la,lo):
    g=lambda k:ec.codes_get(h,k); R=6371200
    if g('gridType')=='lambert': pr=f"+proj=lcc +lat_0={g('LaDInDegrees')} +lon_0={g('LoVInDegrees')} +lat_1={g('Latin1InDegrees')} +lat_2={g('Latin2InDegrees')} +R={R}"
    else: pr=f"+proj=stere +lat_0=90 +lat_ts={g('LaDInDegrees')} +lon_0={g('orientationOfTheGridInDegrees')} +R={R}"
    t=Transformer.from_crs(f'+proj=longlat +R={R}',pr,always_xy=True)
    x0,y0=t.transform(g('longitudeOfFirstGridPointInDegrees'),g('latitudeOfFirstGridPointInDegrees')); x,y=t.transform(lo,la)
    nx,ny=g('Nx'),g('Ny'); dx=g('DxInMetres');dy=g('DyInMetres')
    assert g('jScansPositively')==1 and g('iScansNegatively')==0
    i=np.rint((x-x0)/dx).astype(int);j=np.rint((y-y0)/dy).astype(int); ok=(i>=0)&(j>=0)&(i<nx)&(j<ny)
    alt=g('alternativeRowScanning'); i=np.where((alt==1)&(j%2==1),nx-1-i,i)
    return np.where(ok,j*nx+i,-1)
def one(a):
    e,day=a; f=f'nd/{e}_{day}.npz'
    if os.path.exists(f): return
    kind='snow' if e in('qpf','snow') else 'air'; p=P[P.kind==kind]; res={}
    H={'qpf':['YIUZ98','YIRZ98'],'snow':['YSUZ98','YSRZ98'],'sky':['YAUZ88','YARZ88'],'wspd':['YCUZ88','YCRZ88']}[e]
    for hd,ak in zip(H,[0,1]):
        pre=f"wmo/{e}/{day.replace('-','/')}/{hd}_KWBN_{day.replace('-','')}"
        k=[x for x in re.findall(r'<Key>([^<]*)',_s.get(N,params={'list-type':2,'prefix':pre}).text) if int(x[-4:])<=259]
        if not k: res[ak]=None; continue
        k=min(k,key=lambda x:abs(int(x[-4:])-46)); b=_s.get(N+k,timeout=100).content; i=b.find(b'GRIB'); ix=None; T=[];V=[]
        while i>=0:
            h=ec.codes_new_from_message(b[i:]); L=ec.codes_get(h,'totalLength')
            if ix is None: ix=near(h,p.lat.values,p.lon.values)
            vd,vt=ec.codes_get(h,'validityDate'),ec.codes_get(h,'validityTime'); T.append(calendar.timegm((vd//10000,vd//100%100,vd%100,vt//100,vt%100,0)))
            ec.codes_set(h,'missingValue',9999); v=ec.codes_get_values(h); v=np.where(v>=9999,np.nan,v); V.append(np.where(ix>=0,v[ix],np.nan)); ec.codes_release(h); i=b.find(b'GRIB',i+L)
        res[ak]=(np.array(T),np.array(V,np.float32).T)
    if not res.get(0): return f'{e} {day} missing'
    T,V=res[0]; ak=(p.region=='alaska').values
    if res.get(1):
        T1,V1=res[1]
        for n,t in enumerate(T):
            m=np.where(T1==t)[0]
            if len(m): V[ak,n]=V1[ak,m[0]]
    np.savez_compressed(f,t=T,v=V)
if __name__=='__main__':
    days=[str(d)[:10] for d in pd.date_range(os.environ['START'],os.environ['END'])]
    t=time.time()
    with ProcessPoolExecutor(3) as ex: r=[x for x in ex.map(one,[(e,d) for e in sys.argv[1].split(',') for d in days]) if x]
    print(sys.argv[1],round(time.time()-t),r)
