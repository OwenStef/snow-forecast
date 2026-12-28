# accumulate each model onto each observation window at lead 1..10
import numpy as np,pandas as pd,glob,sys,os
from concurrent.futures import ProcessPoolExecutor
S=pd.read_pickle('S.pkl');o=pd.read_pickle('obs.pkl')
import pickle;G=pickle.load(open('G.pkl','rb'));P=pd.read_pickle('P.pkl');sm=(P.kind=='snow').values
days=pd.date_range(os.environ['START'],os.environ['END']); D0=int(days[0].timestamp())
LE=S.elev.values
def job(m):
    n=len(o); PR=np.full((n,10),np.nan,np.float32);SW=PR.copy();IN=PR.copy()
    k=o.k.values;t0=o.t0.values;t1=o.t1.values
    for d in range(len(days)):
        r0=D0+d*86400
        # lead L: window starts in [r0+(L-1)*24h , +24h)
        L=np.floor((t0-r0)/86400).astype(int)+1; s=np.where((L>=1)&(L<=10))[0]
        if not len(s): continue
        ds=str(days[d])[:10]
        if m=='nws':
            f=f'nd/qpf_{ds}.npz'
            if not os.path.exists(f): continue
            z=np.load(f); t=z['t'];v=z['v'];st=t-21600
            z2=f'nd/snow_{ds}.npz'; q=np.load(z2) if os.path.exists(z2) else None
        else:
            mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m
            f=f'fc/{mm}_{ds}_precipitation.npz';g=f'fc/{mm}_{ds}_temperature_2m.npz'
            if not(os.path.exists(f) and os.path.exists(g)): continue
            z=np.load(f);t=z['t'];v=z['v']; st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]]
            q=np.load(g); E=G[mm][2][sm]
        # hourly grid
        H=np.arange(r0,r0+86400*11,3600); j=np.searchsorted(t,H+3600); ok=(j<len(t)); jj=np.minimum(j,len(t)-1); ok&=(st[jj]<=H)
        w=np.where(ok,3600/(t[jj]-st[jj]),np.nan)
        hp=v[:,jj]*w
        if m=='nws':
            hs=hi=None
            if q is not None:
                tq=q['t']; jq=np.searchsorted(tq,H+3600); okq=jq<len(tq); jq=np.minimum(jq,len(tq)-1); okq&=(tq[jq]-21600<=H); hi=q['v'][:,jq]*np.where(okq,1/6,np.nan)*39.3701
        else:
            tt=q['t'];T=q['v'];x=np.clip((H+1800-tt[0])/3600,0,None)
            a=np.clip(np.searchsorted(tt,H+3600),1,len(tt)-1); fr=np.clip((H+3600-tt[a-1])/(tt[a]-tt[a-1]),0,1)
            hT=T[:,a-1]*(1-fr)+T[:,a]*fr; hT=hT+(E-LE)[:,None]*0.0065
            sh=np.clip((2.5-hT)/2,0,1); ra=np.clip(10-.55*hT,8,18); hs=hp*sh; hi=hs/25.4*ra
        def cum(h): return np.c_[np.zeros(len(h)),np.cumsum(np.nan_to_num(h),1)],np.c_[np.zeros(len(h),int),np.cumsum(np.isnan(h),1)]
        i0=((t0[s]-r0)//3600).astype(int);i1=((t1[s]-r0)//3600).astype(int)
        for h,out in ((hp,PR),(hs,SW),(hi,IN)):
            if h is None: continue
            c,b=cum(h); val=c[k[s],i1]-c[k[s],i0]; bad=b[k[s],i1]-b[k[s],i0]
            out[s,L[s]-1]=np.where(bad>0,np.nan,val)
    np.savez(f'lead_{m}.npz',PR=PR,SW=SW,IN=IN); return m,[round(float(np.isfinite(PR[:,l]).mean()),2) for l in range(10)]
if __name__=='__main__':
    M=['nws']+[m for m in G if m!='dwd_icon_global_native']
    if len(sys.argv)>1: M=sys.argv[1].split(',')
    with ProcessPoolExecutor(3) as e:
        for r in e.map(job,M): print(*r)
