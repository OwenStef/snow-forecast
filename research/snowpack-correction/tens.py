# hourly precip and station-elevation temperature inside each western observation window, per model and lead
import numpy as np,pandas as pd,pickle,os,sys
from concurrent.futures import ProcessPoolExecutor
S=pd.read_pickle('S.pkl');o=pd.read_pickle('obs.pkl');G=pickle.load(open('G.pkl','rb'));P=pd.read_pickle('P.pkl');sm=(P.kind=='snow').values
WEST=['tahoe','california','northwest','idaho','utah','colorado','rockies','southwest']
o=o[o.k.map(S.region).isin(WEST)].reset_index(drop=True);days=pd.date_range('2026-09-22','2026-12-24');D0=int(days[0].timestamp());LE=S.elev.values
k,t0=o.k.values,o.t0.values;LD=[1,2,3,4,5]
def job(m):
    P_=np.full((len(o),5,24),np.nan,np.float32);T_=P_.copy()
    for d in range(len(days)):
        r0=D0+d*86400;L=np.floor((t0-r0)/86400).astype(int)+1;s=np.where((L>=1)&(L<=5))[0]
        if not len(s):continue
        ds=str(days[d])[:10];mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m
        f=f'fc/{mm}_{ds}_precipitation.npz';g=f'fc/{mm}_{ds}_temperature_2m.npz'
        if not(os.path.exists(f) and os.path.exists(g)):continue
        z=np.load(f);t,v=z['t'],z['v'];st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]];q=np.load(g);E=G[mm][2][sm]
        H=np.arange(r0,r0+86400*6,3600);j=np.searchsorted(t,H+3600);ok=j<len(t);jj=np.minimum(j,len(t)-1);ok&=st[jj]<=H
        hp=v[:,jj]*np.where(ok,3600/(t[jj]-st[jj]),np.nan)
        tt,T=q['t'],q['v'];a=np.clip(np.searchsorted(tt,H+3600),1,len(tt)-1);fr=np.clip((H+3600-tt[a-1])/(tt[a]-tt[a-1]),0,1)
        hT=T[:,a-1]*(1-fr)+T[:,a]*fr+(E-LE)[:,None]*.0065
        ix=((t0[s]-r0)//3600).astype(int)[:,None]+np.arange(24)
        P_[s,L[s]-1]=hp[k[s][:,None],ix];T_[s,L[s]-1]=hT[k[s][:,None],ix]
    np.savez(f'T_{m}.npz',P=P_,T=T_);return m
if __name__=='__main__':
    o.to_pickle('west.pkl')
    with ProcessPoolExecutor(3) as e:
        for r in e.map(job,[m for m in G if m!='dwd_icon_global_native']):print(r,flush=True)
