import pandas as pd,numpy as np,itertools
from lib import W1,W2,EQ,mix,boot
p=pd.read_csv('points.csv'); N=len(p); XY=np.c_[p.lat*111.2,p.lon*111.2*np.cos(np.radians(42))]; EL=p.elev.values
d=pd.read_parquet('out/sb.parquet'); d=d[(d.nm>=8)&d.water.notna()&d.fw.notna()]; a=d[d.start<'2025-07']; b=d[d.start>='2025-07']; wk=((a.start.dt.isocalendar().week.astype(int)//2)%2).values
def raw(t):
    g=t.groupby('i')[['fw','water']].sum(); g=g[g.fw>50]; tot=g.water.sum()/g.fw.sum(); f=np.full(N,np.nan); f[g.index]=(1.08*(g.water+60*tot)/(g.fw+60)/tot); return f
def app(x,i,f,s):
    cap,th,dr,wh,same=s; z=np.clip(np.nan_to_num(f,nan=1.),1/(1+cap),1+cap); z=np.maximum(z,1) if dr=='up' else z; z=np.where(same,z,1) if wh=='steady' else z; return x+(z[i]-1)*np.maximum(x-th*25.4,0) if th else x*z[i]
def sc(y,x,c): st=(y>=12.7)|(x>=12.7); e,e0=abs(c-y),abs(x-y); return e.mean()/e0.mean()-1,e[st].mean()/e0[st].mean()-1
H=[raw(a[wk==q]) for q in(0,1)]; F=raw(a); same=(np.sign(np.log(H[0]))==np.sign(np.log(H[1]))); print('stations with factor',np.isfinite(F).sum(),'steady',same.sum())
S=list(itertools.product((.1,.15,.2,.25,.35,.5,9.),(0,.1,.2,.3,.5),('both','up'),('all','steady'))); R=[]
for s in S:
    v=[]
    for q in(0,1):
        # steadiness inside the fitting half: split it again by week, so the scored half is never used
        t=a[wk==q]; h=[raw(t[(t.start.dt.isocalendar().week.astype(int)%2).values==r]) for r in(0,1)] if s[3]=='steady' else None; sm=np.sign(np.log(h[0]))==np.sign(np.log(h[1])) if h else None
        u=a[wk!=q]; v.append(sc(u.water.values,u.fw.values,app(u.fw.values,u.i.values,H[q],(*s,sm))))
    R.append((*s,*(100*np.mean(v,0))))
R=pd.DataFrame(R,columns='cap th dir where all storm'.split()); ok=R[R['all']<=0].sort_values('storm'); print(ok.head(8).round(2).to_string(index=False)); print(R[(R.th==0)&(R.dir=='both')&(R['where']=='all')].round(2).to_string(index=False)); B=tuple(ok.iloc[0][['cap','th','dir','where']]); print('PICK',B)
D=np.hypot(XY[:,None,0]-XY[None,:,0],XY[:,None,1]-XY[None,:,1]); D[np.abs(EL[:,None]-EL[None])>250]=1e9; D[:,~np.isfinite(F)]=1e9; np.fill_diagonal(D,1e9); j=D.argmin(1); m=D.min(1)
T=np.where(m<=5,F[j],np.nan); Ts=np.where(m<=5,same[j],False); T10=np.where((m>5)&(m<=10),F[j],np.nan); T10s=same[j]
def rep(t,y,x,i,day,f,sm):
    k=np.isfinite(f[i]); y,x,i,day=y[k],x[k],i[k],day[k]; c=app(x,i,f,(*B,sm)); st=(y>=12.7)|(x>=12.7); e,e0=abs(c-y),abs(x-y); q=boot((e-e0)[st],day[st])/e0[st].sum()*1.; 
    dd=(e-e0)[st]; ds=day[st]; u,ix=np.unique(ds,return_inverse=True); A=np.bincount(ix,dd); C=np.bincount(ix,e0[st]); r=np.random.default_rng(0).integers(0,len(u),(2000,len(u))); q=100*A[r].sum(1)/C[r].sum(1)
    g=pd.DataFrame(dict(i=i[st],d=dd)).groupby('i').d.sum(); g=g[g!=0]; print(f'{t:34s} st {len(np.unique(i)):3d} | all {100*(e.mean()/e0.mean()-1):+5.1f}% | storm {100*dd.sum()/e0[st].sum():+5.1f}% ({np.quantile(q,.025):+.1f} to {np.quantile(q,.975):+.1f}) n {st.sum()} | total {100*(x.sum()/y.sum()-1):+.0f} -> {100*(c.sum()/y.sum()-1):+.0f}% | stations better {(g<0).mean():.0%} of {len(g)}')
RR=np.load('out/R12.npy'); O=np.load('out/O12.npy'); nd=RR.shape[0]; sets=[('winter 25-26',b.water.values,b.fw.values,b.i.values,b.start.dt.floor('D').values)]
for L in(0,1,2):
    y=O[L:L+nd]; X=RR[:,:,L,:11]; q,i=np.where(np.isfinite(y)&(np.isfinite(X).sum(-1)>=7)); sets.append((f'fall day {L+1}',y[q,i],mix(X[q,i],W1 if L==0 else W2),i,q))
for nm,f,sm in(('own station',F,same),('from a station within 5 km',T,Ts),('from one 5 to 10 km away',T10,T10s)):
    for t in sets: rep(nm+', '+t[0],*t[1:],f,sm)
print('\nshare of resampled days on which the storm miss is lower')
for nm,f in(('own',F),('within 5 km',T),('5 to 10 km',T10)):
    for t,y,x,i,day in sets:
        k=np.isfinite(f[i]); Y,X_,I,Q=y[k],x[k],i[k],day[k]; st=(Y>=12.7)|(X_>=12.7); e=(abs(X_*f[I]-Y)-abs(X_-Y))[st]; u,ix=np.unique(Q[st],return_inverse=True); A=np.bincount(ix,e); r=np.random.default_rng(1).integers(0,len(u),(5000,len(u))); print(nm,t,(A[r].sum(1)<0).mean().round(3))
