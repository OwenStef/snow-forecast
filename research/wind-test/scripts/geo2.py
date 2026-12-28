import pandas as pd,numpy as np,shapely,struct,urllib.request,os,io,math
import tifffile
T=pd.read_pickle('aerial.pkl'); P=pd.read_csv('lpts2.csv')[['resort','lat','lon']]; P=pd.concat([P,pd.DataFrame([dict(resort='sugarloaf',lat=45.045,lon=-70.31),dict(resort='sundayriver',lat=44.47,lon=-70.87)])])
P=P[~P.resort.isin(['alpine'])]
KEEP={'chair_lift','gondola','cable_car','mixed_lift','t-bar'}
T['g']=T.geometry.map(shapely.from_wkb); T['nm']=T.names.map(lambda n:(n or {}).get('primary') if isinstance(n,dict) else None); T['tg']=T.source_tags.map(lambda s:dict(s) if s is not None else {})
L=T[T['class'].isin(KEEP)&(T.g.map(lambda g:g.geom_type)=='LineString')]; Y=T[T['class']=='pylon']; yx=np.array([(g.x,g.y) for g in Y.g if g.geom_type=='Point'])
R=30.
def dem(r,lat,lon):
    f=f'dem/{r}.npy'; n,m=440,440; h=.06; w=h/math.cos(math.radians(lat)); b=(lon-w,lat-h,lon+w,lat+h)
    if not os.path.exists(f):
        u=f'https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox={b[0]},{b[1]},{b[2]},{b[3]}&bboxSR=4326&imageSR=4326&size={m},{n}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image'
        for k in range(6):
            try: a=tifffile.imread(io.BytesIO(urllib.request.urlopen(u,timeout=90).read())); break
            except Exception as e: print(r,k,e); __import__('time').sleep(3+5*k)
        np.save(f,a)
    return np.load(f),b
out=[]
for _,p in P.iterrows():
    Z,b=dem(p.resort,p.lat,p.lon); n,m=Z.shape; dy=(b[3]-b[1])/n*111195; dx=(b[2]-b[0])/m*111195*math.cos(math.radians(p.lat))
    def z(lo,la): 
        c=np.clip((lo-b[0])/(b[2]-b[0])*m-.5,0,m-1.01); r=np.clip((b[3]-la)/(b[3]-b[1])*n-.5,0,n-1.01); i,j=r.astype(int),c.astype(int); f,g=r-i,c-j; return Z[i,j]*(1-f)*(1-g)+Z[i+1,j]*f*(1-g)+Z[i,j+1]*(1-f)*g+Z[i+1,j+1]*f*g
    kx=111195*math.cos(math.radians(p.lat)); near=L[L.g.map(lambda g:abs(g.centroid.x-p.lon)<.06/math.cos(math.radians(p.lat))*.93 and abs(g.centroid.y-p.lat)<.055)]
    for _,l in near.iterrows():
        g=l.g; s=[g.interpolate(q,normalized=True) for q in np.linspace(0,1,21)]; x,y=np.array([q.x for q in s]),np.array([q.y for q in s]); e=z(x,y)
        if e[-1]<e[0]: x,y,e=x[::-1],y[::-1],e[::-1]
        ln=math.hypot((x[-1]-x[0])*kx,(y[-1]-y[0])*111195); az=math.degrees(math.atan2((x[-1]-x[0])*kx,(y[-1]-y[0])*111195))%360
        o=dict(resort=p.resort,id=l.id,name=l.nm,cls=l['class'],occ=l.tg.get('aerialway:occupancy'),det=l.tg.get('aerialway:detachable'),bub=l.tg.get('aerialway:bubble'),length=ln,az=az,bot=e[0]*3.28084,top=e[-1]*3.28084,mx=e.max()*3.28084)
        th=np.radians(np.arange(0,360,22.5)); U=slice(10,21)
        def tpi(r): return e-np.mean([z(x+r*np.sin(t)/kx,y+r*np.cos(t)/111195) for t in th],0)
        t1,t2=tpi(500.),tpi(1500.); o['tpi500']=t1.max(); o['tpi1500']=t2.max(); o['tpi1500u']=t2[U].mean()
        D=np.array([100.,200,300,450,600,800,1000,1300,1600]); 
        for k,t in enumerate(th):  # shelter: steepest look up toward where the wind comes from, 8 m above ground
            sx=np.max([np.degrees(np.arctan((z(x+q*np.sin(t)/kx,y+q*np.cos(t)/111195)-e-8)/q)) for q in D],0); o[f's{int(k*22.5*10):04d}']=np.sort(sx[6:])[:5].mean()   # its most exposed third, upper 70%
        out.append(o)
G=pd.DataFrame(out); G.to_pickle('geo.pkl'); print(G.groupby('resort').size().to_dict()); q=G[G.resort=='sugarloaf']; print(q[['name','cls','occ','det','length','az','bot','top','tpi500','tpi1500','s2700','s3150','s0000','s2250','s0900']].round(0).to_string())
