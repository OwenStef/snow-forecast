import numpy as np,pandas as pd,sys,warnings; warnings.filterwarnings('ignore')
from build import MODELS,p,EL
from scipy.optimize import nnls
from sklearn.cluster import KMeans
from sklearn.ensemble import HistGradientBoostingRegressor as HG
A=pd.read_parquet('out/tw.parquet'); Fa=pd.read_parquet('out/tf.parquet'); ter=pd.read_csv('sterr.csv').set_index('id').reindex(p.id)
g=KMeans(40,n_init=3,random_state=0).fit_predict(np.c_[p.lat*69,p.lon*52]); fo=(np.random.default_rng(2).permutation(40)%5)[g]
S={'24-25':A[A.date<'2025-07-01'],'25-26':A[A.date>'2025-07-01'],**{f'fall day {k}':Fa[Fa.L==k] for k in(1,2,3)}}
S={k:v[(v[['h_'+m for m in MODELS]].notna().sum(axis=1)>=8)].reset_index(drop=True) for k,v in S.items()}
TP=[c for c in ter.columns if c.startswith('tpi')]; 
def XY(d,q): X=d[[q+'_'+m for m in MODELS]].values.astype(float); return X,d[dict(h='TMAX',l='TMIN')[q]].values
def av(X,w): f=np.isfinite(X); return (np.where(f,X,0)*w).sum(1)/(f*w).sum(1)
def wt(X,y):
    k=np.isfinite(X).all(1); X,y=X[k],y[k]; bx,by=X.mean(0),y.mean(); Z=X-bx; n=len(y); G=np.vstack([Z/np.sqrt(n),1e3*np.ones(11)/1]); v,_=nnls(G,np.r_[(y-by)/np.sqrt(n),1e3]); return .5*v/v.sum()+.5/11
def geo(d): i=d.i.values; return np.c_[np.ones(len(d)),np.nanmean(d[['d_'+m for m in MODELS]].values,1)/300,np.nan_to_num(ter[TP].values[i])/100]
def fit(n,d,q):
    X,y=XY(d,q)
    if n=='T0': w=np.ones(11); return lambda e:av(XY(e,q)[0],w)
    w=wt(X,y); base=lambda e:av(XY(e,q)[0],w)
    if n=='T1': return base
    if n=='T2': b=np.median(y-base(d)); return lambda e:base(e)+b
    r=y-base(d)
    if n=='T3a':
        G=geo(d)[:,:2]; b=np.linalg.lstsq(G,r,rcond=None)[0]; return lambda e:base(e)+geo(e)[:,:2]@b
    if n=='T3': G=geo(d); k=np.isfinite(r); b=np.linalg.lstsq(G[k],r[k],rcond=None)[0]; return lambda e:base(e)+geo(e)@b
    Q=lambda e:np.c_[XY(e,q)[0],base(e),geo(e)[:,1:],pd.to_datetime(e.date).dt.month,EL[e.i.values]]
    m=HG(max_iter=200,min_samples_leaf=300,l2_regularization=20,random_state=0).fit(Q(d),r); return lambda e:base(e)+m.predict(Q(e))
def rep(l,d,q,c):
    X,y=XY(d,q); b=av(X,np.ones(11)); k=np.isfinite(c)&np.isfinite(b); y,b,c=y[k],b[k],c[k]; u,ii=np.unique(d.date.values[k],return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); e,e0=abs(c-y),abs(b-y); z=100*(np.bincount(ii,e)[r].sum(1)/np.bincount(ii,e0)[r].sum(1)-1)
    print(f'{l:26s} {e0.mean():.2f}->{e.mean():.2f} {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) bias {(b-y).mean():+.1f}->{(c-y).mean():+.1f} over 8F off {100*(e0>8).mean():.1f}->{100*(e>8).mean():.1f}%',flush=True)
def cross(n,d,q,tr):
    c=np.zeros(len(d)); f=fo[d.i.values]; ft=fo[tr.i.values]
    for k in range(5): z=f==k; c[z]=fit(n,tr[ft!=k],q)(d[z])
    return c
if __name__=='__main__':
    t=S['24-25']
    for q in 'hl':
        print({'h':'HIGH','l':'LOW'}[q],dict(zip([m[:8] for m in MODELS],(wt(*XY(t,q))*11).round(2))))
        for n in('T1','T2','T3a','T3','T4'): rep(n+' tuning',t,q,cross(n,t,q,t))
        G=geo(t); print('  T3 terms',TP,np.linalg.lstsq(G,XY(t,q)[1]-fit('T1',t,q)(t),rcond=None)[0].round(2))
