import pandas as pd,numpy as np,urllib.request,io,math,concurrent.futures as cf
from PIL import Image
h=pd.read_csv('have.csv'); c=pd.read_csv('cand.csv').drop_duplicates('id').set_index('id'); ids=[i for i in h[h.hrs>300].id.unique()]
Z=13; T={}
S={i:(c.lat[i],c.lon[i],c['name'][i],c.elev[i],c.area[i],c.region[i]) for i in ids}
S['784SNTL']=(39.18986,-120.26576,'Palisades Tahoe SNOTEL',8010,'Palisades Tahoe','tahoe'); S['518SNTL']=(38.92431,-119.91641,'Heavenly SNOTEL',8540,'Heavenly','tahoe')
def px(y,x): n=256*2**Z; return (x+180)/360*n,(1-math.asinh(math.tan(math.radians(y)))/math.pi)/2*n
Q={}
for i,(y,x,*_) in S.items():
    Q[i]=[px(y,x)]+[px(y+r*math.cos(a)/111320,x+r*math.sin(a)/111320/math.cos(math.radians(y))) for r in(500,1000,2000) for a in np.arange(16)*math.pi/8]
need={(int(a)//256,int(b)//256) for q in Q.values() for a,b in q}
def g(t):
    b=urllib.request.urlopen(f'https://elevation-tiles-prod.s3.amazonaws.com/terrarium/{Z}/{t[0]}/{t[1]}.png',timeout=40).read(); a=np.asarray(Image.open(io.BytesIO(b)).convert('RGB')).astype(float); return t,a[...,0]*256+a[...,1]+a[...,2]/256-32768
with cf.ThreadPoolExecutor(16) as e: T=dict(e.map(g,need))
R=[]
for i,q in Q.items():
    v=np.array([T[int(a)//256,int(b)//256][int(b)%256,int(a)%256] for a,b in q]); s=S[i]
    R.append((i,s[2][:32],s[5],s[4],round(s[3]),round(v[0]*3.28084),round(v[0]-v[1:].mean()),round((v[0]>v[1:]).mean()*100),s[0],s[1]))
t=pd.DataFrame(R,columns='id name region area elev dem_ft tpi_m pct_below lat lon'.split()).sort_values('tpi_m'); t.to_csv('tpi.csv',index=False); print(t.iloc[:,:8].to_string())
