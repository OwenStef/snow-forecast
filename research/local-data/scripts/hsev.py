import json,os,sys,numpy as np,datetime as dt,collections as C
import sh2; P={p['id']:p for p in json.load(open('hs3.json'))}; sh2.P=P
from sh2 import share,melt
_l=np.load
def day(m,i,y):
    f=f'hs/{m}/{i}_{y}.npz'
    if not os.path.exists(f): return None
    os.makedirs('sh/_t',exist_ok=True)
    z=np.load(f); R=z['precipitation']; 
    if np.isnan(R).mean()>.05: return None
    T,S=z['temperature_2m'],z['snowfall_water_equivalent']; T=np.where(np.isnan(T),np.nanmean(T),T); n=len(T)//24-1; dz=(P[i]['el']-float(z['elev']))/1000; T,R,S=[np.nan_to_num(x[8:8+n*24]).reshape(n,24) for x in(T,R,S)]; w=(R+.002)/(R+.002).sum(1,keepdims=True)
    return dict(p=R.sum(1)*np.exp(.4*np.clip(dz,-1,1)),raw=R.sum(1),Tw=(T*w).sum(1)-6.5*dz,Tm=T.mean(1)-6.5*dz,s=np.clip(S.sum(1)/np.maximum(R.sum(1),.05),0,1),dz=dz)
G=['ifs','dwd_icon','ncep_gfs013']; X={'cmc_gem_hrdps':0,'dwd_icon_eu':0,'metno_nordic_pp':0}; D=[]
for i,p in P.items():
    d={m:day(m,i,p['y']) for m in G}
    if any(v is None for v in d.values()): continue
    for m in X: d[m]=day(m,i,p['y'])
    D.append((p,d))
print(len(D)); hs=np.array([p['hs'] for p,_ in D]); reg=np.array([p['reg'] for p,_ in D])
def pr(p,d,ms):
    ms=[m for m in ms if d[m] is not None]
    if not ms: return np.nan
    k=(dt.date.fromisoformat(p['t'])-dt.date(p['y'],10,1)).days-1; s=melt(np.mean([d[m]['p'] for m in ms],0),share(d['ifs']),d['ifs']['Tm'])[k]; return s/(250+100*np.clip((k-61)/150,0,1))*100
def show(n,ms):
    s=np.array([pr(p,d,ms) for p,d in D]); e=(s-hs)/hs; f=lambda m:(lambda q:'%4d %3.0f/%3.0f/%+3.0f'%(len(q),100*np.median(abs(q)),100*np.mean(np.minimum(1,abs(q))),100*np.median(q)) if len(q)>9 else '  -')(e[m&~np.isnan(e)])
    print(n.ljust(14),'all',f(reg!=''),*[f'| {g} {f(reg==g)}' for g,c in C.Counter(reg).most_common(8)])
for n,m in(('ECMWF',['ifs']),('ICON',['dwd_icon']),('GFS',['ncep_gfs013']),('three',G),('HRDPS',['cmc_gem_hrdps']),('ICON-EU',['dwd_icon_eu']),('MetNo',['metno_nordic_pp']),('three+regional',G+list(X)),('4: +HRDPS',G+['cmc_gem_hrdps'])): show(n,m)
