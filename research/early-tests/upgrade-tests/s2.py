# storm correction, hourly: rain and snow water measured since the 00Z run began, up to hour H -> the next 6, 12, 24 hours
from lib import *
import s1,warnings;warnings.filterwarnings('ignore')
h=pd.read_pickle('hourly.pkl');ix={i:n for n,i in enumerate(S.id)};h['k']=h.id.map(ix);KS=np.unique(h.k[~h.id.str.contains(':AK:')])
WE=s1.WT;G0=int(pd.Timestamp('2026-09-22').timestamp())//3600
tz=np.where(np.isfinite(S.tz.values.astype(float)),S.tz.values.astype(float),-8);h=h[h.k.isin(KS)];hr=(pd.to_datetime(h.date).values.astype('datetime64[s]').astype('int64')//3600-tz[h.k].astype(int)-G0)
N=24*97;pos={a:i for i,a in enumerate(KS)};A=np.full((len(KS),N),np.nan,np.float32);g=(hr>=0)&(hr<N);A[[pos[a] for a in h.k[g]],hr[g]]=h.v[g].astype(float)
# forecasts: rebuild hourly series from the 00Z run of each day, hours 0..47
import pickle,os
P=pd.read_pickle('P.pkl');sm=(P.kind=='snow').values;days=pd.date_range('2026-09-22','2026-12-24');F=np.full((len(KS),len(days),48),np.nan,np.float32)
for d,dd in enumerate(days):
    ds=str(dd)[:10];r0=int(dd.timestamp());n=0;w=0
    for m in MS:
        mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m;f=f'fc/{mm}_{ds}_precipitation.npz'
        if not os.path.exists(f):continue
        z=np.load(f);t,v=z['t'],z['v'][KS];st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]];H=r0+np.arange(48)*3600;j=np.searchsorted(t,H+3600);ok=j<len(t);jj=np.minimum(j,len(t)-1);ok&=st[jj]<=H
        x=v[:,jj]*np.where(ok,3600/(t[jj]-st[jj]),np.nan)/25.4;q=np.isfinite(x);W=WE[m][0];n=n+np.where(q,x,0)*W;w=w+q*W
    F[:,d]=np.where(w>3,n/np.maximum(w,1e-9),np.nan)
u=np.c_[S.lat[KS]*69,S.lon[KS]*69*np.cos(np.radians(S.lat[KS]))];D=np.hypot(*(u[:,None]-u[None]).transpose(2,0,1))+np.abs(S.elev.values[KS][:,None]-S.elev.values[KS][None])*3.28/300
base=np.arange(len(days))*24;WK=np.arange(len(days))//7;uw=np.unique(WK);print('stations',len(KS),'hourly filled',np.isfinite(A).mean().round(2))
def obs(a,b):
    v=A[:,base+b]-A[:,base+a];return np.where((v>-.3)&(v<10),np.clip(v,0,None),np.nan)
for H0 in(8,12,18):
  for back in(6,12):
    if back>H0:continue
    yA,fA=obs(H0-back,H0),F[:,:,H0-back:H0].sum(2)
    for ln in(6,12,24):
      y,b=obs(H0,H0+ln),F[:,:,H0:H0+ln].sum(2);ok=np.isfinite(y)&np.isfinite(b);y=np.where(ok,y,0);b=np.where(ok,b,0)
      for own in(0,1):
        C={}
        for R in(8,15,30):
            w=np.exp(-D/R)*(D<3*R)
            if not own:np.fill_diagonal(w,0)
            g=np.isfinite(yA)&np.isfinite(fA);s=w@g;ya=w@np.where(g,yA,0)/np.maximum(s,1e-9);fa=w@np.where(g,fA,0)/np.maximum(s,1e-9)
            for kk in(.1,.25,.5):
                r=np.where(s>.3,np.clip((ya+kk)/(fa+kk),.4,2.5),1)
                for al in(.15,.3,.5,.75):C[R,kk,al]=b*r**al
        mid=ok&(np.maximum(ya,fa)>=.15)&(b>=.1);e=lambda f,g,p:(np.abs(f-y)**p*g).sum(0)@(WK[:,None]==uw);b1,b2=e(b,ok,1),e(b,ok,2);T={c:(e(f,ok,1),e(f,ok,2)) for c,f in C.items()};f=b.copy()
        for t in uw:
            tr=abs(uw-t)>1;c=min(C,key=lambda c:T[c][0][tr].sum()/b1[tr].sum()+T[c][1][tr].sum()/b2[tr].sum());f[:,WK==t]=C[c][:,WK==t]
        ii=np.random.default_rng(0).integers(0,len(uw),(800,len(uw)));o_=[]
        for n,g,p in(('all',ok,1),('mid-storm',mid,1),('mse',ok,2)):
            a,q=e(f,g,p),e(b,g,p);z=np.percentile((a[ii].sum(1)/q[ii].sum(1)-1)*100,[5,95]);o_.append(f'{n} {(a.sum()/q.sum()-1)*100:+.1f}[{z[0]:+.1f},{z[1]:+.1f}]')
        print(f'at hour {H0}, last {back}h -> next {ln}h {"own+near" if own else "near"}',*o_,'n',mid.sum(),c)
print('--- targets with another station within 8 miles');dn=np.where(np.eye(len(KS),dtype=bool),99,D).min(1);c8=dn<8;print(c8.sum(),'stations')
for H0,back,ln in((8,6,24),(12,12,24),(18,12,24)):
    yA,fA=obs(H0-back,H0),F[:,:,H0-back:H0].sum(2);y,b=obs(H0,H0+ln),F[:,:,H0:H0+ln].sum(2);ok=np.isfinite(y)&np.isfinite(b)&c8[:,None];w=np.exp(-D/8)*(D<8);np.fill_diagonal(w,0);g=np.isfinite(yA)&np.isfinite(fA);s=w@g;ya=w@np.where(g,yA,0)/np.maximum(s,1e-9);fa=w@np.where(g,fA,0)/np.maximum(s,1e-9);r=np.where(s>0,np.clip((ya+.5)/(fa+.5),.4,2.5),1)
    print(H0,back,ln,{al:round(float(np.nansum(np.where(ok,abs(b*r**al-y),0))/np.nansum(np.where(ok,abs(b-y),0))*100-100),1) for al in(.15,.3,.5,.75,1)})
