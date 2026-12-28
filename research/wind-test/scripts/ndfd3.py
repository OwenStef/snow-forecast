# NWS gust grids at the points: python3 ndfd.py FROM TO  (issue day). Writes nd/DAY.npz
import eccodes as ec,numpy as np,pandas as pd,sys,urllib.request,os,datetime as dt
from concurrent.futures import ProcessPoolExecutor
from ls import ls
P=pd.read_csv('lpts2.csv'); EL,HD=os.environ['EL'],os.environ['HD']; B='https://noaa-ndfd-pds.s3.amazonaws.com/'
def lcc(lat,lon):
    R=6371200.; n=np.sin(np.radians(25)); t=lambda a:np.tan(np.pi/4+np.radians(a)/2); F=np.cos(np.radians(25))*t(25)**n/n; r=R*F/t(lat)**n; th=n*np.radians(lon+95); return r*np.sin(th),-r*np.cos(th)
x,y=lcc(P.lat.values,P.lon.values); x0,y0=lcc(20.191999,238.445999-360); I=np.rint((x-x0)/2539.703).astype(int); J=np.rint((y-y0)/2539.703).astype(int)
def day(d):
    f=f'nd3_{EL}/{d}.npz'
    if os.path.exists(f): return
    try:
        k=[a for a,s in ls('noaa-ndfd-pds',f"wmo/{EL}/{d.replace('-','/')}/{HD}",'')]
        if not k: return print(d,'no files')
        m=lambda a:abs(int(a[-4:-2])*60+int(a[-2:])-21*60); a=min(k,key=m); b=urllib.request.urlopen(B+a,timeout=120).read(); T=[];V=[];p=0
        want0,want1=pd.Timestamp(d)+pd.Timedelta('36h'),pd.Timestamp(d)+pd.Timedelta('75h')
        while (p:=b.find(b'GRIB',p))>=0:
            n=int.from_bytes(b[p+8:p+16],'big'); g=ec.codes_new_from_message(b[p:p+n]); p+=n
            t=pd.to_datetime(f"{ec.codes_get(g,'validityDate')}{ec.codes_get(g,'validityTime'):04d}",format='%Y%m%d%H%M')
            if want0<=t<=want1:
                ec.codes_set(g,'missingValue',9999); z=ec.codes_get_values(g).reshape(1377,2145); assert ec.codes_get(g,'jScansPositively')==1 and ec.codes_get(g,'alternativeRowScanning')in(0,1)
                j=ec.codes_get(g,'alternativeRowScanning'); 
                if j and not d=='x': z=z.copy(); z[1::2]=z[1::2,::-1]
                v=z[J,I]; V.append(np.where(v>9000,np.nan,v*(2.23694 if EL!='wdir' else 1))); T.append(t)
            ec.codes_release(g)
        np.savez(f,t=np.array(T,'datetime64[s]'),v=np.array(V),key=a)
    except Exception as e: print(d,repr(e)[:120],flush=True)
if __name__=='__main__':
    D=[str(x.date()) for x in pd.date_range(sys.argv[1],sys.argv[2])]
    with ProcessPoolExecutor(4) as e: list(e.map(day,D))
    print('done',len(D))
