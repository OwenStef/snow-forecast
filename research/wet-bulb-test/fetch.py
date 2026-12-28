import omfiles,fsspec,asyncio,time,numpy as np,pandas as pd,sys,json,urllib.request,os
R=6371229.
def lcc(lat,lon,ref,lon0,R):
    n=np.sin(np.radians(ref)); t=lambda a:np.tan(np.pi/4+np.radians(a)/2); F=np.cos(np.radians(ref))*t(ref)**n/n; r=R*F/t(lat)**n; r0=0
    th=n*np.radians(lon-lon0); return r*np.sin(th),-r*np.cos(th)
def grid(m,lat,lon,shape):
    if m=='ncep_nbm_conus': ref,l0,r,dx,sw=25,-95,6371200.,2539.703,(19.228985,-126.27699)
    elif m=='ncep_hrrr_conus': ref,l0,r,dx,sw=38.5,-97.5,6371229.,3000.,(21.137995,-122.72)
    else:
        ny,nx=shape; b={'ncep_gfs013':-89.912125,'cma_grapes_global':-89.9375}.get(m,-90.)
        dy={'ncep_gfs013':2*89.912125/1535,'ukmo_global_deterministic_10km':179.90625/1919,'cma_grapes_global':2*89.9375/(ny-1)}.get(m,180/(ny-1)); return (lat-b)/dy,(lon+180)/(0.125 if m=='dwd_icon' else 360/nx)
    x,y=lcc(lat,lon,ref,l0,r); x0,y0=lcc(*sw,ref,l0,r); return (y-y0)/dx,(x-x0)/dx
SP=[('2024-10-28','2025-05-02'),('2025-10-28','2026-05-02'),('2026-10-28','2026-12-27')]
async def main(m):
    fs=fsspec.filesystem('s3',anon=True,asynchronous=True,client_kwargs={'region_name':'us-west-2'},config_kwargs={'max_pool_connections':64}); await fs.set_session()
    B='openmeteo/data/'; meta=json.load(urllib.request.urlopen(f'https://openmeteo.s3.amazonaws.com/data/{m}/static/meta.json')); L,dt=meta['chunk_time_length'],meta['temporal_resolution_seconds']
    p=pd.read_csv('points.csv'); h=await omfiles.OmFileReaderAsync.from_fsspec(fs,B+m+'/static/HSURF.om'); shape=h.shape
    if len(shape)==1: raise SystemExit(('flat hsurf',shape))
    fy,fx=grid(m,p.lat.values,p.lon.values,shape); y,x=np.rint(fy).astype(int),np.rint(fx).astype(int); inside=(y>0)&(x>0)&(y<shape[0]-1)&(x<shape[1]-1)
    y0,x0=y[inside].min()-1,x[inside].min()-1; H=await h.read_array((slice(int(y0),int(y[inside].max()+2)),slice(int(x0),int(x[inside].max()+2))))
    Y,X,E=[],[],[]
    for i in range(len(p)):
        if not inside[i]: Y.append(-1);X.append(-1);E.append(np.nan);continue
        q=H[y[i]-1-y0:y[i]+2-y0,x[i]-1-x0:x[i]+2-x0].astype(float); d=np.where(q<=-999,1e9,abs(q-p.elev[i])); k=4 if d.flat[4]<=100 or d.min()>1500 else int(d.argmin())
        Y.append(y[i]+k//3-1);X.append(x[i]+k%3-1);E.append(q.flat[k])
    Y,X,E=map(np.array,(Y,X,E)); ok=np.isfinite(E); print(m,shape,'in',ok.sum(),'elev corr',round(np.corrcoef(E[ok&(E>-999)],p.elev[ok&(E>-999)])[0,1],4),'median abs diff',np.median(abs(E-p.elev)[ok]),flush=True)
    ch=sorted({c for a,b in SP for c in range(int(pd.Timestamp(a).timestamp()//(L*dt)),int(pd.Timestamp(b).timestamp()//(L*dt))+1)})
    sem=asyncio.Semaphore(48); out={}; t0=time.time(); miss=[]
    async def rd(v,c):
        try: r=await omfiles.OmFileReaderAsync.from_fsspec(fs,f'{B}{m}/{v}/chunk_{c}.om')
        except Exception as e: miss.append((v,c,repr(e)[:60])); return
        flat=len(r.shape)==2; cs=r.chunks[-2]; idx=(Y*shape[1]+X) if flat else X; a=np.full((len(p),L),np.nan,'f4'); key={}
        for i in np.where(ok)[0]: key.setdefault((0 if flat else int(Y[i]),int(idx[i])//cs),[]).append(i)
        async def one(k,l):
            s=slice(k[1]*cs,min(r.shape[-2],(k[1]+1)*cs)); ix=(s,slice(None)) if flat else (slice(k[0],k[0]+1),s,slice(None))
            for n in range(5):
                try:
                    async with sem: z=await r.read_array(ix)
                    break
                except Exception as e:
                    if n==4: raise
                    await asyncio.sleep(1+n)
            z=z.reshape(-1,L)
            for i in l: a[i]=z[idx[i]-s.start]
        await asyncio.gather(*[one(k,l) for k,l in key.items()]); out[v,c]=a
    V=('temperature_2m','relative_humidity_2m','precipitation')
    for i in range(0,len(ch),4):
        await asyncio.gather(*[rd(v,c) for c in ch[i:i+4] for v in V])
        if i==0: print(m,len(ch),'chunks; first 4:',round(time.time()-t0),'s',flush=True)
    t=np.concatenate([np.arange(L)*dt+c*L*dt for c in ch]); g={v:np.concatenate([out.get((v,c),np.full((len(p),L),np.nan,'f4')) for c in ch],1) for v in V}
    np.savez(f'fc/{m}.npz',t=t,dt=dt,E=E,**g); print(m,'done',round(time.time()-t0),'s missing',miss[:4],len(miss),{v:round(float(np.isfinite(a).mean()),3) for v,a in g.items()},flush=True)
asyncio.run(main(sys.argv[1]))
