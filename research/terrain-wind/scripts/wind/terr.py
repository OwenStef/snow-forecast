import pandas as pd,numpy as np,urllib.request,io,math,concurrent.futures as cf
from PIL import Image
W='/mnt/project-files/wind-test/'; P=pd.read_csv(W+'stations.csv').drop_duplicates('id'); ids=set(pd.read_csv(W+'table_winter.csv',usecols=['id']).id)|set(pd.read_csv(W+'table_fall.csv',usecols=['id']).id)
P=P[P.id.isin(ids)].reset_index(drop=True); Z=12; n=256*2**Z
def px(y,x): return (x+180)/360*n,(1-np.arcsinh(np.tan(np.radians(y)))/math.pi)/2*n
R=np.array([100.,200,350,500,750,1000,1500,2000,3000,4000,5000,7000,10000]); A=np.radians(np.arange(0,360,10))
Q=[]
for _,s in P.iterrows():
    r,a=np.meshgrid(R,A); y=s.lat+r*np.cos(a)/111195; x=s.lon+r*np.sin(a)/111195/math.cos(math.radians(s.lat)); a0=px(np.array([[s.lat]]),np.array([[s.lon]])); Q.append((px(y,x),a0))
need={(int(a)//256,int(b)//256) for q in Q for X,Y in q for a,b in zip(X.ravel(),Y.ravel())}|{(int(a+d)//256,int(b+e)//256) for q in Q for X,Y in q for a,b in zip(X.ravel(),Y.ravel()) for d in(0,1) for e in(0,1)}
print(len(P),'stations',len(need),'tiles')
def g(t):
    for k in range(4):
        try: b=urllib.request.urlopen(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{t[0]}/{t[1]}.png',timeout=40).read(); break
        except Exception as e: 
            if k==3: raise
    a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype('f4'); return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
with cf.ThreadPoolExecutor(16) as e: T=dict(e.map(g,need))
def z(X,Y):
    o=np.empty(X.shape)
    for k in np.ndindex(X.shape):
        a,b=int(X[k]),int(Y[k]); f,h=X[k]-a,Y[k]-b; v=lambda i,j:T[i//256,j//256][j%256,i%256]; o[k]=v(a,b)*(1-f)*(1-h)+v(a+1,b)*f*(1-h)+v(a,b+1)*(1-f)*h+v(a+1,b+1)*f*h
    return o
out=[]
for (_,s),(q,q0) in zip(P.iterrows(),Q):
    e=z(*q); c=z(*q0)[0,0]; o=dict(id=s.id,area=s.area,region=s.region,net=s.net,lat=s.lat,lon=s.lon,elev_m=c,rep_m=s.elev*.3048,exposed=s.exposed)
    for lim in(500,1000,2000,5000,10000):
        d=e[:,R<=lim]; o[f'tpi{lim}']=c-d.mean(); 
        if lim in(1000,5000): o[f'below{lim}']=(d<c).mean()
    o['slope']=np.degrees(np.arctan(np.hypot(*[np.mean((e[:,1]-c)/200*f(A))*2 for f in(np.sin,np.cos)])))
    o['relief']=e[:,R<=5000].max()-e[:,R<=5000].min()
    ang=np.degrees(np.arctan((e-c-6)/R))
    for lim in(1000,5000):
        sx=ang[:,R<=lim].max(1)
        for k in range(36): o[f'sx{lim}_{k*10}']=sx[k]
    out.append(o)
D=pd.DataFrame(out); D.to_csv('/home/user/tw/terr.csv',index=False); print(D[['elev_m','rep_m','tpi500','tpi2000','tpi10000','below1000','slope']].describe().round(1)); print('bad elev',D[abs(D.elev_m-D.rep_m)>60][['id','elev_m','rep_m']].to_string())
D.rename(columns={'rep_m':'e'}).assign(elev=lambda d:d.e/.3048)[['id','lat','lon','elev']].to_csv('/home/user/tw/points.csv',index=False)
