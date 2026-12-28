# python3 hz.py NAME TZ FROM TO H0 H1 : HRRR analysis wind near a point, hourly local H0..H1. Points come from hzpts.csv (name,lat,lon,elev_ft)
import sys,urllib3,numpy as np,pandas as pd,numcodecs,concurrent.futures as cf
from ls import ls
name,tz,a,b,h0,h1=sys.argv[1:7]; P=pd.read_csv('hzpts.csv').set_index('name'); la,lo=P.lat[name],P.lon[name]
F=[('surface','GUST'),('10m_above_ground','UGRD'),('10m_above_ground','VGRD'),('80m_above_ground','UGRD'),('80m_above_ground','VGRD'),('925mb','UGRD'),('925mb','VGRD'),('850mb','UGRD'),('850mb','VGRD'),('700mb','UGRD'),('700mb','VGRD'),('2m_above_ground','TMP')]
R=6371229.; n=np.sin(np.radians(38.5)); t=lambda q:np.tan(np.pi/4+np.radians(q)/2); C=np.cos(np.radians(38.5))*t(38.5)**n/n
def xy(la,lo): r=R*C/t(la)**n; th=n*np.radians(lo+97.5); return r*np.sin(th),-r*np.cos(th)
x0,y0=xy(21.138123,-122.719528); x,y=xy(la,lo); J,I=round((x-x0)/3000),round((y-y0)/3000); th=n*np.radians(lo+97.5)

if len(sys.argv)>7: F=[f for f in F if f[0] in('surface','700mb','2m_above_ground')]
H=urllib3.PoolManager(maxsize=80,retries=urllib3.Retry(4,backoff_factor=.5,status_forcelist=[500,502,503])); B=numcodecs.Blosc()
def get(u,l,v):
    k=f'https://hrrrzarr.s3.amazonaws.com/sfc/{u:%Y%m%d}/{u:%Y%m%d_%H}z_anl.zarr/{l}/{v}/{l}/{v}/{I//150}.{J//150}'
    try: r=H.request('GET',k,timeout=urllib3.Timeout(connect=5,read=12))
    except Exception: return np.nan
    if r.status!=200: return np.nan
    try: z=np.frombuffer(numcodecs.blosc.decompress(r.data),'<f2').reshape(150,150)
    except Exception:
        try: z=np.frombuffer(numcodecs.blosc.decompress(r.data),'<f4').reshape(150,150)
        except Exception: return np.nan
    i,j=I%150,J%150; q=z[max(0,i-1):i+2,max(0,j-1):j+2].astype(float); return float(q.max()) if v=='GUST' else float(z[i,j])
T=[(d+pd.Timedelta(hours=h)) for d in pd.date_range(a,b,tz=tz) if d.month in(11,12,1,2,3,4,5) for h in range(int(h0),int(h1)+1)]
J_=[(t_,l,v) for t_ in T for l,v in F]
with cf.ThreadPoolExecutor(40) as e: V=list(e.map(lambda q:get(q[0].tz_convert('UTC'),q[1],q[2]),J_))
D=pd.DataFrame({'t':[q[0] for q in J_],'k':[f'{q[1].split("_")[0]}_{q[2]}' for q in J_],'v':V}).pivot(index='t',columns='k',values='v'); m=2.23694; o=pd.DataFrame(index=D.index); o['gust']=D.surface_GUST*m
for l,c in(('10m','10'),('80m','80'),('925mb','925'),('850mb','850'),('700mb','700')):
    if f'{l}_UGRD' not in D: continue
    u,v=D[f'{l}_UGRD'],D[f'{l}_VGRD']; ue,ve=u*np.cos(th)+v*np.sin(th),-u*np.sin(th)+v*np.cos(th); o['s'+c]=np.hypot(ue,ve)*m; o['d'+c]=np.degrees(np.arctan2(-ue,-ve))%360
o['t2']=(D['2m_TMP']-273.15)*1.8+32; o.to_pickle(f'hz/{name}_{a[:4]}.pkl'); print(name,a,len(o),o.isna().mean().round(3).to_dict()); print(o.describe().round(1).to_string())
