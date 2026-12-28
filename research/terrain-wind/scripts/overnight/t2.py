import sys; sys.path.insert(0,'/home/user/bt')
import os,numpy as np,pandas as pd
from build import MODELS,p
def av(X,w): f=np.isfinite(X); return (np.where(f,X,0)*w).sum(1)/(f*w).sum(1)
W={'h':np.array([1,.5,.5,3.6,.5,1.7,.5,.5,.6,.5,1.]),'l':np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5])}
A=pd.read_parquet('out/tw.parquet'); F=pd.read_parquet('out/tf.parquet'); S={'24-25':A[A.date<'2025-07-01'],'25-26':A[A.date>'2025-07-01'],**{f'fall day {k}':F[F.L==k] for k in(1,2,3)}}
def rep(l,y,b,c,day):
    u,ii=np.unique(day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); e,e0=abs(c-y),abs(b-y); z=100*(np.bincount(ii,e)[r].sum(1)/np.bincount(ii,e0)[r].sum(1)-1)
    print(f'{l:36s} n{len(y)} {e0.mean():.2f}->{e.mean():.2f} {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) bias {(b-y).mean():+.1f}->{(c-y).mean():+.1f} over 8F off {100*(e0>8).mean():.1f}->{100*(e>8).mean():.1f}%')
sk=p.ski.values; net=p.net.str[3:].values
for q,k in(('l','TMIN'),('h','TMAX')):
    for s,d in S.items():
        X=d[[q+'_'+m for m in MODELS]].values.astype(float); ok=np.isfinite(X).sum(1)>=7; X,y,i,day=X[ok],d[k].values[ok],d.i.values[ok],d.date.values[ok]; b=av(X,np.ones(11)); c={'weights':av(X,W[q])}
        if q=='h': c={'equal +1.0':b+1,'weights +1.6':av(X,W[q])+1.6}
        g=(abs(b-y)<30)
        for n,v in c.items():
            for t,z in(('all',g),('near ski',g&sk[i])): rep(f'{k} {n} {s} {t}',y[z],b[z],v[z],day[z])
