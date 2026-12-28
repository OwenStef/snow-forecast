# models.py MODEL run|stitched FROM TO HOUR : gusts (mph) at the points. Writes fc/MODEL_{run,st}.npz
import omfiles,fsspec,asyncio,sys,json,urllib.request,numpy as np,pandas as pd,os,struct
from ls import ls
VAR=os.environ.get('VAR','wind_gusts_10m'); m,mode,a,b,hh=sys.argv[1:6]; tag=sys.argv[6] if len(sys.argv)>6 else mode; P=pd.read_csv(os.environ.get('PTS','points.csv')); lat,lon,el=P.lat.values,P.lon.values,P.elev.values*.3048
def lcc(lat,lon,ref,lon0,R):
    n=np.sin(np.radians(ref)); t=lambda a:np.tan(np.pi/4+np.radians(a)/2); F=np.cos(np.radians(ref))*t(ref)**n/n; r=R*F/t(lat)**n; th=n*np.radians(lon-lon0); return r*np.sin(th),-r*np.cos(th)
def grid(m,lat,lon,shape):
    if m=='ncep_nbm_conus': ref,l0,r,dx,sw=25,-95,6371200.,2539.703,(19.228985,-126.27699)
    elif m in('ncep_hrrr_conus','ncep_rrfs_conus'): ref,l0,r,dx,sw=38.5,-97.5,6371229.,3000.,(21.137995,-122.72)
    else:
        ny,nx=shape; b={'cma_grapes_global':-89.9375}.get(m,-90.); dy={'ukmo_global_deterministic_10km':179.90625/1919,'cma_grapes_global':2*89.9375/(ny-1)}.get(m,180/(ny-1)); return (lat-b)/dy,(lon+180)/(0.125 if m=='dwd_icon' else 360/nx)
    x,y=lcc(lat,lon,ref,l0,r); x0,y0=lcc(*sw,ref,l0,r); return (y-y0)/dx,(x-x0)/dx
async def main():
    fs=fsspec.filesystem('s3',anon=True,asynchronous=True,client_kwargs={'region_name':'us-west-2'},config_kwargs={'max_pool_connections':64}); await fs.set_session(); O=omfiles.OmFileReaderAsync.from_fsspec
    h=await O(fs,f'openmeteo/data/{m}/static/HSURF.om'); shape=h.shape
    if m=='dwd_icon_global_native':
        g=await O(fs,f'openmeteo/data/{m}/static/coordinates.om'); 
        f='icon_xy.npz'
        if not os.path.exists(f):
            c={}
            for i in range(g.num_children): 
                q=await g.get_child_by_index(i)
                if q.name.lower() not in('lat','lon','latitude','longitude'): continue
                c[q.name]=np.asarray(await q.read_array((slice(None),)*len(q.shape))).ravel()
            np.savez(f,**c)
        c=np.load(f); k=list(c.keys()); print(k,{x:(c[x].shape,float(c[x].min()),float(c[x].max())) for x in k}); la=c[[x for x in k if 'lat' in x.lower()][0]]; lo=c[[x for x in k if 'lon' in x.lower()][0]]
        H=np.asarray(await h.read_array((slice(None),slice(None)))).ravel(); Y=np.zeros(len(P),int); X=[]
        for i in range(len(P)):
            d=(la-lat[i])**2+((lo-lon[i])*np.cos(np.radians(lat[i])))**2; n=np.argsort(d)[:6]; e=abs(H[n]-el[i]); X.append(n[0] if e[0]<=100 else n[int(e.argmin())])
        X=np.array(X); E=H[X]
    else:
        fy,fx=grid(m,lat,lon,shape); y,x=np.rint(fy).astype(int),np.rint(fx).astype(int); y0,x0=y.min()-1,x.min()-1; H=await h.read_array((slice(int(y0),int(y.max()+2)),slice(int(x0),int(x.max()+2)))); Y,X,E=[],[],[]
        for i in range(len(P)):
            q=H[y[i]-1-y0:y[i]+2-y0,x[i]-1-x0:x[i]+2-x0].astype(float); d=np.where(q<=-999,1e9,abs(q-el[i])); k=4 if d.flat[4]<=100 or d.min()>1500 else int(d.argmin()); Y.append(y[i]+k//3-1);X.append(x[i]+k%3-1);E.append(q.flat[k])
        Y,X,E=map(np.array,(Y,X,E))
    print(m,'elev corr',round(np.corrcoef(E,el)[0,1],3),'median diff m',np.median(abs(E-el)),flush=True)
    if mode=='run': F=[(str(d.date()),f'openmeteo/data_run/{m}/{d:%Y/%m/%d}/{hh}Z/{VAR}.om',None) for d in pd.date_range(a,b)]
    else:
        M=json.load(urllib.request.urlopen(f'https://openmeteo.s3.amazonaws.com/data/{m}/static/meta.json')); L,dt=M['chunk_time_length'],M['temporal_resolution_seconds']
        F=[(c,f'openmeteo/data/{m}/{VAR}/chunk_{c}.om',(L,dt)) for c in range(int(pd.Timestamp(a).timestamp()//(L*dt)),int(pd.Timestamp(b).timestamp()//(L*dt))+1)]
    sem=asyncio.Semaphore(40); T={};V={}; miss=[]
    async def one(key,f,ld):
        try: r=await O(fs,f)
        except FileNotFoundError: miss.append(key); return
        nt=r.shape[-1]; cs=r.chunks[-2]; flat=len(r.shape)==2 and m!='dwd_icon_global_native'; nx=shape[1] if len(shape)>1 else 0
        if ld: t=(np.arange(nt)+key*ld[0])*ld[1]
        else:
            j=json.loads(await fs._cat_file(f.replace(VAR+'.om','meta.json'))); t=pd.to_datetime([q.rstrip('Z') for q in j['valid_times']]).values.astype('datetime64[s]').astype('int64')
            if len(t)!=nt: miss.append((key,len(t),nt)); t=t[:nt] if len(t)>nt else None
            if t is None: return
        z=np.full((len(P),nt),np.nan,'f4'); G={}
        for i in range(len(P)): G.setdefault((0,(int(Y[i])*nx+int(X[i]))//cs) if flat else (int(Y[i]),int(X[i])//cs),[]).append(i)
        async def rd(k,l):
            s=slice(k[1]*cs,min(r.shape[-2],(k[1]+1)*cs))
            for n in range(5):
                try:
                    async with sem: q=await r.read_array((s,slice(0,nt)) if len(r.shape)==2 else (slice(k[0],k[0]+1),s,slice(0,nt)))
                    break
                except Exception:
                    if n==4: raise
                    await asyncio.sleep(1+n)
            q=q.reshape(-1,nt)
            for i in l: z[i]=q[(int(Y[i])*nx+int(X[i]) if flat else X[i])-s.start]
        await asyncio.gather(*[rd(k,l) for k,l in G.items()]); T[key]=t; V[key]=z*2.23694
    for i in range(0,len(F),6): await asyncio.gather(*[one(*q) for q in F[i:i+6]])
    k=sorted(T); os.makedirs(os.environ.get('OUT','fc'),exist_ok=True); np.savez(f'{os.environ.get('OUT','fc')}/{m}_{tag}.npz',keys=np.array([str(q) for q in k]),n=np.array([len(T[q]) for q in k]),t=np.concatenate([T[q] for q in k]),v=np.concatenate([V[q] for q in k],1)); print(m,'done',len(k),'missing',miss[:15],'nan',round(float(np.isnan(np.concatenate([V[q] for q in k],1)).mean()),3),'max',np.nanmax(np.concatenate([V[q] for q in k],1)),flush=True)
asyncio.run(main())
