# station-day tables from fc/: out/M.npz (three models and two ensemble averages, days 1 to 7) and out/E_*.npz (every run, days 2 and 5)
import numpy as np,pandas as pd,os,sys
from concurrent.futures import ProcessPoolExecutor as P
from dl import RUNS,N,p
MOD=['hres','gfs','nbm','ecmean','gefsmean']
EL=p.elev.values; TE=np.load('gfs_elev.npy'); OFF=((p.net=='GHCN').values).astype(int) # US observers: days from 12Z
os.makedirs('out',exist_ok=True)
def rd(w,d,k='p'):
    f=f'fc/{w}_{d:%Y%m%d}.npz'; return np.load(f)[k] if os.path.exists(f) else None
def kind(t): # the site's rule: share that is snow, and inches of snow per inch of water, at the station's height
    t=t+(TE-EL)*.0065; return np.clip((2.5-t)/2,0,1),np.clip(10-.55*t,8,18)
def day(x,L): # x: ... x 29 pieces x N
    i=4*(L-1)+OFF[None,:]+np.arange(4)[:,None]; return x[...,i,np.arange(N)]
def one(d):
    g=rd('gefs',d); 
    out=np.full((7,5,3,N),np.nan,'f4')
    if g is None: return out
    gt=rd('gefs',d,'t'); f=rd('gfs',d); f=g[0] if f is None else f
    m=dict(hres=rd('hres',d),gfs=f,nbm=rd('nbm',d),ecmean=rd('mean',d),gefsmean=g.mean(0)); sh,r=kind(gt.mean(0))
    for k,n in enumerate(MOD):
        x=m[n]
        if x is None: continue
        x=np.maximum(x,0) if n!='hres' else np.maximum(x,0)
        for L in range(1,8): out[L-1,k]=np.stack([day(x,L).sum(0),day(x*sh,L).sum(0),(day(x*sh*r,L)/25.4).sum(0)])
    return out
def ens(d):
    e=rd('ens',d); g=rd('gefs',d)
    if e is None or g is None: return None
    gt=rd('gefs',d,'t'); sh,r=kind(gt); q,s=kind(gt.mean(0)); gm=g.mean(0); o=[]
    for j,L in enumerate((2,5)):
        a=day(g*sh,L).sum(-2); b=(day(g*sh*r,L)/25.4).sum(-2); w=day(gm,L)+1e-3; S=day(q,L); R=day(s,L); z=e[2*j+OFF,:,np.arange(N)].T.clip(0)
        o.append(np.stack([np.concatenate([z*(w*S).sum(0)/w.sum(0),a]),np.concatenate([z/25.4*(w*S*R).sum(0)/w.sum(0),b])]))
    return np.stack(o).astype('f4') # 2 leads x (snow water mm, inches) x 81 x N
def saveE(d):
    x=ens(d)
    if x is not None: np.save(f'out/E_{d:%Y%m%d}.npy',x)
    return x is not None
if __name__=='__main__':
    with P(4) as ex:
        if sys.argv[1]=='M': np.save('out/M.npy',np.stack(list(ex.map(one,RUNS,chunksize=8))))
        else: print(sum(ex.map(saveE,RUNS[::2],chunksize=4)),'ensemble runs')
