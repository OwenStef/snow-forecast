# python3 prep.py lidar_dir out.npz : one row per 50 m square and flight, lidar beside model
import sys,os,json,glob,datetime as dt,numpy as np
from scipy.ndimage import uniform_filter,map_coordinates,distance_transform_edt
from lid import X0,Y0,X1,Y1,C5
D,OUT=sys.argv[1:3];K=10;fl=sorted(f[:-4] for f in os.listdir(D) if f.endswith('.npz'))
L={d:dict(np.load(f'{D}/{d}.npz')) for d in fl}
# snow-free ground: the snow surface less the depth, middle of all flights
G=np.nanmedian([np.where((L[d]['sv']>.5)&(L[d]['dv']>.5),L[d]['dtm']-L[d]['sd'],np.nan) for d in fl[:15]],0).astype('f4')
bad=~np.isfinite(G);i=distance_transform_edt(bad,return_distances=False,return_indices=True);H=G[tuple(i)]
def slope(h,m): # plane over about m meters
    k=int(round(m/2/C5));k=max(k,1);s=uniform_filter(h,2*k+1) if k>1 else h
    e=(np.roll(s,-k,1)-np.roll(s,k,1))/(2*k*C5);n=(np.roll(s,k,0)-np.roll(s,-k,0))/(2*k*C5);return e,n
# least-squares plane by moments, the way terrain.mjs does it
def plane(h,m):
    k=max(1,int(round(m/2/C5)));o=np.arange(-k,k+1);q=(o**2).sum()*len(o)*C5
    from scipy.ndimage import correlate1d as c
    one=np.ones(len(o));return c(c(h,o.astype(float),1),one,0)/q,-c(c(h,o.astype(float),0),one,1)/q
e20,n20=plane(H,20);e50,n50=plane(H,50);S5=np.degrees(np.arctan(np.hypot(e20,n20)))
tpi=lambda m:H-uniform_filter(H,int(m/C5)|1)
yy,xx=np.mgrid[:H.shape[0],:H.shape[1]].astype('f4');sx=np.zeros_like(H)
W=[]
for az in (240,255,270,285,300):
    a=np.radians(az);b=np.full(H.shape,-9.,'f4')
    for r in range(20,301,20): b=np.maximum(b,(map_coordinates(H,[yy-np.cos(a)*r/C5,xx+np.sin(a)*r/C5],order=1,mode='nearest')-H)/r)
    W.append(np.degrees(np.arctan(b)))
sx=np.mean(W,0)
ny,nx=H.shape[0]//K,H.shape[1]//K;box=lambda a:np.nanmean(a[:ny*K,:nx*K].reshape(ny,K,nx,K),(1,3))
hi=np.nanmedian([np.where(L[d]['cv']>.5,L[d]['hi'],np.nan) for d in fl],0)
F=dict(z=box(H),slope=box(S5),e=box(e50),n=box(n50),t100=box(tpi(100)),t300=box(tpi(300)),sx=box(sx),tree=box(hi),land=1-box(bad*1.))
F['asp']=(np.degrees(np.arctan2(-F['e'],-F['n'])))%360
x=X0+(np.arange(nx)+.5)*C5*K;y=Y1-(np.arange(ny)+.5)*C5*K;XX,YY=np.meshgrid(x,y);F['x'],F['y']=XX,YY
F['block']=((XX-X0)//1000+100*((YY-Y0)//1000)).astype(int);F['half']=(((XX-X0)//1000+(YY-Y0)//1000)%2).astype(int)
Z=[1600,1900,2200,2500];M={}
def model(year,t):
    if (year,t) in M: return M[year,t]
    T=np.full((4,3,8),np.nan)
    for a,z in enumerate(Z):
        for b,g in ((1,15),(2,35)):
            o=json.load(open(f'{os.environ.get("MD","m")}/{year}_{z}_{g}.json'))['o'];v=[np.interp(t,*np.array(o[str(k)]).T) for k in range(9)]
            T[a,b]=v[1:];T[a,0]=v[0]
    M[year,t]=T;return T
def stretch(H): return 1+(np.clip(np.exp(.066-.3*np.log(np.maximum(H,5)/100)),1,1.35)-1)*np.clip((H-10)/20,0,1)
def at(T,z,s,asp):
    a=np.clip((z-1600)/300,0,2.999);b=np.interp(s,[0,15,35],[0,1,2]).clip(0,1.999);c=asp/45%8
    A,B,C=[np.floor(v).astype(int) for v in(a,b,c)];o=0
    for i in(0,1):
        for j in(0,1):
            for k in(0,1): o=o+T[A+i,B+j,(C+k)%8]*np.where(i,a-A,1-a+A)*np.where(j,b-B,1-b+B)*np.where(k,c-C,1-c+C)
    return o*stretch(o)
R={k:[] for k in [*F,'obs','mod','flat','pole','fl','win']}
for f,d in enumerate(fl):
    q=dt.date.fromisoformat(d);w=q.year-(q.month<9);t=(dt.datetime(q.year,q.month,q.day,19)-dt.datetime(1970,1,1)).total_seconds()*1e3;T=model(w,t)
    sv=L[d]['sv'];sd=np.where(sv>.5,L[d]['sd'],np.nan);ok=(box((sv>.5)*1.)>=.8)&np.isfinite(F['tree'])&(F['land']>.8)
    st=json.load(open(f'wx{w}.json'))['st'][0]['days'];p=st.get(d,{}).get('depth',np.nan)
    R['obs'].append(box(sd)[ok]*100);R['mod'].append(at(T,F['z'],F['slope'],F['asp'])[ok]);R['flat'].append(at(T,F['z'],F['slope']*0,F['asp'])[ok])
    for k in F: R[k].append(F[k][ok])
    n=ok.sum();R['pole'].append(np.full(n,p*2.54));R['fl'].append(np.full(n,f));R['win'].append(np.full(n,w))
np.savez(OUT,flights=np.array(fl),**{k:np.concatenate(v) for k,v in R.items()});np.save(OUT[:-4]+'_ground.npy',G)
print(OUT,len(fl),'flights',sum(map(len,R['obs'])),'rows')
