import omfiles,fsspec,numpy as np,os,requests
U='https://openmeteo.s3.us-west-2.amazonaws.com/'
def lcc(lat,lon,ref,lon0,R):
    n=np.sin(np.radians(ref)); t=lambda a:np.tan(np.pi/4+np.radians(a)/2); F=np.cos(np.radians(ref))*t(ref)**n/n; r=R*F/t(lat)**n
    th=n*np.radians(lon-lon0); return r*np.sin(th),-r*np.cos(th)
def static(m,f):
    q=f'raw/{m}_{f}'
    if not os.path.exists(q): open(q,'wb').write(requests.get(U+f'data/{m}/static/{f}').content)
    return omfiles.OmFileReader.from_path(q)
def pick(q,e): # Open-Meteo's land choice: the centre cell if within 100 m, else the closest height of the 3 x 3
    d=np.where(q<=-999,1e9,abs(q-e)); return 4 if d[4]<=100 or d.min()>1500 else int(d.argmin())
def cells(m,p):
    h=static(m,'HSURF.om'); H=np.asarray(h[...]).astype(float); lat,lon=p.lat.values,p.lon.values; n=len(p); Y=np.full(n,-1); X=np.full(n,-1); E=np.full(n,np.nan)
    if m=='dwd_icon_global_native':
        c=static(m,'coordinates.om'); a,b=[np.asarray(c.get_child_by_name(k)[...]).ravel().astype(float) for k in('lat','lon')]; H=H.ravel(); from scipy.spatial import cKDTree as K
        v=lambda a,b:np.stack([np.cos(np.radians(a))*np.cos(np.radians(b)),np.cos(np.radians(a))*np.sin(np.radians(b)),np.sin(np.radians(a))],-1)
        _,j=K(v(a,b)).query(v(lat,lon),k=9)
        for i in range(n):
            q=H[j[i]]; o=[*q[1:5],q[0],*q[5:]]; oj=[*j[i][1:5],j[i][0],*j[i][5:]]; k=pick(np.array(o),p.elev[i]); X[i]=oj[k]; Y[i]=0; E[i]=o[k]
        return Y,X,E
    ny,nx=H.shape
    if m=='ncep_nbm_conus': a=(25,-95,6371200.,2539.703,19.228985,-126.27699)
    elif m in('ncep_hrrr_conus','ncep_rrfs_conus'): a=(38.5,-97.5,6371229.,3000.,21.137995,-122.72)
    else: a=None
    if a:
        x,y=lcc(lat,lon,a[0],a[1],a[2]); x0,y0=lcc(a[4],a[5],a[0],a[1],a[2]); fy,fx=(y-y0)/a[3],(x-x0)/a[3]
    else:
        b={'ncep_gfs013':-89.912125,'cma_grapes_global':-89.9375}.get(m,-90.); dy={'ncep_gfs013':2*89.912125/1535,'ukmo_global_deterministic_10km':179.90625/1919,'cma_grapes_global':2*89.9375/(ny-1)}.get(m,180/(ny-1)); fy,fx=(lat-b)/dy,(lon+180)/(0.125 if m=='dwd_icon' else 360/nx)
    for i in range(n):
        y,x=int(round(fy[i])),int(round(fx[i]))
        if not(0<y<ny-1 and 0<x<nx-1): continue
        q=H[y-1:y+2,x-1:x+2].ravel(); k=pick(q,p.elev[i]); Y[i]=y+k//3-1; X[i]=x+k%3-1; E[i]=q[k]
    return Y,X,E
