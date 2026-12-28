import json,sys,io,math,time,urllib.request,concurrent.futures as cf,numpy as np,os,hashlib
from PIL import Image
import tifffile
D='/tmp/dem/t/'; AS={k:i*45 for i,k in enumerate(['N','NE','E','SE','S','SW','W','NW'])}
def get(u):
    f=D+hashlib.md5(u.encode()).hexdigest()
    if os.path.exists(f): b=open(f,'rb').read(); return b or None
    for k in range(4):
        try: b=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'terrain-test'}),timeout=40).read(); break
        except urllib.error.HTTPError as e:
            if e.code==404: b=b''; break
            if k==3: raise
            time.sleep(3*(k+1))
        except Exception:
            if k==3: raise
            time.sleep(2)
    open(f,'wb').write(b); return b or None
def dec(b): a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype('f8'); return a[...,0]*256+a[...,1]+a[...,2]/256-32768
def num(x): return max(3,min(41,x))
def merc(lat,lon,n): return (lon+180)/360*n,(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*n
def field(url,size,tops,lat,lon,half):
    """heights around a point: a function of metres east and north"""
    for z in tops:
        n=size*2**z; m=half/111195; o=m/math.cos(math.radians(lat)); x0,y0=merc(lat+m,lon-o,n); x1,y1=merc(lat-m,lon+o,n)
        tx=range(int(x0-2)//size,int(x1+2)//size+1); ty=range(int(y0-2)//size,int(y1+2)//size+1)
        T={(i,j):get(url.format(z=z,x=i,y=j)) for i in tx for j in ty}
        if all(T.values()): break
    else: return None
    A=np.block([[dec(T[i,j]) for i in tx] for j in ty])
    def h(e,nn):
        X,Y=merc(lat+nn/111195,lon+e/111195/math.cos(math.radians(lat)),n); X=X-tx[0]*size-.5; Y=Y-ty[0]*size-.5; a=np.floor(X).astype(int); b=np.floor(Y).astype(int); f=X-a; g=Y-b
        a=np.clip(a,0,A.shape[1]-2); b=np.clip(b,0,A.shape[0]-2)
        return A[b,a]*(1-f)*(1-g)+A[b,a+1]*f*(1-g)+A[b+1,a]*(1-f)*g+A[b+1,a+1]*f*g
    return h,z
G=np.linspace(-.5,.5,11); E,N=np.meshgrid(G,G); Q=(E**2).sum()
def plane(h,W): z=h(E*W,N*W); e=(E*z).sum()/Q/W; n=(N*z).sum()/Q/W; return math.degrees(math.atan(math.hypot(e,n))),math.degrees(math.atan2(-e,-n))%360
WS=[10,20,30,50,80,120]
def one(p):
    lat,lon=p['lat'],p['lon']; r=dict(p)
    m=field('https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',512,(14,13,12),lat,lon,70)
    a=field('https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{z}/{x}/{y}.png',256,(14,13),lat,lon,50)
    if not m or not a: return None
    r['z']=m[1]; r['mE']=float(m[0](np.array(0.),np.array(0.))); r['bE']=float(a[0](np.array(0.),np.array(0.)))
    r['m']=[plane(m[0],w) for w in WS]; r['b']=plane(a[0],80); return r
def glo(la,lo):
    """Copernicus GLO-90, the grid behind Open-Meteo's elevation address: one file per degree, read whole"""
    a,o=math.floor(la),math.floor(lo); n=f"Copernicus_DSM_COG_30_{'S' if a<0 else 'N'}{abs(a):02d}_00_{'W' if o<0 else 'E'}{abs(o):03d}_00_DEM"
    b=get(f'https://copernicus-dem-90m.s3.amazonaws.com/{n}/{n}.tif'); return (tifffile.imread(io.BytesIO(b)),a,o) if b else None
def api(R):
    """what ground() gives: five points 90 m apart, each the height of the nearest cell"""
    s=90/111200; K={(math.floor(p['lat']),math.floor(p['lon'])) for p in R}|{(math.floor(p['lat']+d*.001),math.floor(p['lon']+e*.002)) for p in R for d in(-1,1) for e in(-1,1)}
    with cf.ThreadPoolExecutor(12) as x: T=dict(zip(K,x.map(lambda k:glo(k[0]+.5,k[1]+.5),K)))
    for p in R:
        e=s/math.cos(p['lat']*math.pi/180); z=[]
        for u,v in((0,0),(1,0),(-1,0),(0,1),(0,-1)):
            la,lo=p['lat']+u*s,p['lon']+v*e; g=T[math.floor(la),math.floor(lo)]
            if not g: z=None; break
            H=g[0]; r=min(H.shape[0]-1,round((g[1]+1-la)*H.shape[0])); c=min(H.shape[1]-1,round((lo-g[2])*H.shape[1])); z.append(float(H[r,c]))
        if z: n=(z[1]-z[2])/180; e=(z[3]-z[4])/180; p['aE']=z[0]; p['a']=(math.degrees(math.atan(math.hypot(n,e))),math.degrees(math.atan2(-e,-n))%360)
if __name__=='__main__':
    src,out,most=sys.argv[1],sys.argv[2],int(sys.argv[3]); P=json.load(open(src)); S=set();L=[]
    for p in sorted(P,key=lambda p:hashlib.md5(p['id'].encode()).hexdigest()):
        try:
            la,lo=p['pos'].split(); sl=float(p['sl']); el=float(p['el']); A=AS[p['as']]
            if min(len(x.split('.')[1]) if '.' in x else 0 for x in(la,lo))<4 or not 10<=sl<=50: continue
        except Exception: continue
        la,lo=float(la),float(lo); c=(round(la*1112),round(lo*1112*math.cos(math.radians(la))))
        if c in S: continue
        S.add(c); L.append(dict(id=p['id'],c=p['c'],r=p.get('r'),lat=la,lon=lo,el=el,sl=sl,asp=A))
    print(len(L),'usable'); L=L[:most]
    def safe(p):
        try: return one(p)
        except Exception as e: print('x',p['id'],repr(e)[:80]); return None
    with cf.ThreadPoolExecutor(24) as x: R=[r for r in x.map(safe,L) if r]
    api(R); R=[p for p in R if 'a' in p]; json.dump(R,open(out,'w')); print(len(R),'scored')
