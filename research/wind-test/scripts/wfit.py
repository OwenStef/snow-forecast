import sys,pandas as pd,numpy as np,warnings,time; warnings.filterwarnings('ignore'); pd.set_option('display.width',250)
from sklearn.linear_model import LogisticRegression as LR
from joblib import Parallel,delayed
ll=lambda y,p:-(y*np.log(np.clip(p,.002,.998))+(1-y)*np.log(1-np.clip(p,.002,.998)))
def dum(s): u,i=np.unique(s,return_inverse=True); return np.eye(len(u))[i]
def folds(w,k=15): u=np.unique(w); r=np.random.default_rng(0).permutation(len(u)); return np.array([r[np.searchsorted(u,x)]%min(k,len(u)) for x in w])
def cv(M,y,F):
    p=np.zeros(len(y))
    for f in np.unique(F):
        t=F!=f
        p[~t]=LR(C=3.,max_iter=300).fit(M[t],y[t]).predict_proba(M[~t])[:,1] if y[t].sum()>2 else y[t].mean()
    return p
def boot(d,g,n=1000): d=pd.Series(d).groupby(g).sum().values; r=np.random.default_rng(1); return (np.array([r.choice(d,len(d)).sum() for _ in range(n)])>0).mean()
def one(res,a):
    h=a.groupby('lift').y.sum(); q=a[(a.resort==res)&a.lift.isin(h[h>=4].index)].reset_index(drop=True)
    if q.y.sum()<20: return f'{res}: {int(q.y.sum())} holds on lifts with 4+, too few'
    y=q.y.values; F=folds(q.wk.values); g=q.wk.values; I=dum(q.lift); s=lambda v:((v-v.mean())/v.std()).values[:,None]; G=q.gmean/10; R=np.radians(q.dir); A=q.sp/10
    d=lambda V:np.c_[V*np.sin(R),V*np.cos(R)]/1.
    Ms={'usual':I,'gust':np.c_[I,G],'aloft':np.c_[I,A],'gust+aloft':np.c_[I,G,A],'gust+dir':np.c_[I,G,d(G)],'aloft+dir':np.c_[I,A,d(A)],'all+dir':np.c_[I,G,A,d(G)],'all+dir2':np.c_[I,G,A,d(G),G*np.sin(2*R),G*np.cos(2*R)]}
    P={n:ll(y,cv(M,y,F)) for n,M in Ms.items()}; o=[f'{res}: {int(y.sum())}/{len(y)} lifts {I.shape[1]} days {q.day.nunique()} holdweeks {q[q.y==1].wk.nunique()}']
    o+=[f'{n} {1-e.sum()/P["usual"].sum():.3f}' for n,e in P.items() if n!='usual']; o+=[f'gust>usual {boot(P["usual"]-P["gust"],g):.0%}',f'dir helps gust {boot(P["gust"]-P["gust+dir"],g):.0%}',f'dir helps all {boot(P["gust+aloft"]-P["all+dir"],g):.0%}']
    m=LR(C=3.,max_iter=500).fit(Ms['gust+dir'],y); b=m.coef_[0]; k=I.shape[1]; w=np.degrees(np.arctan2(b[k+1],b[k+2]))%360; o.append(f'worst from {w:.0f}, dir/speed {np.hypot(b[k+1],b[k+2])/b[k]:.2f}')
    return ' | '.join(o)
if __name__=='__main__':
    a=pd.read_pickle('W.pkl'); a=a[a.gmean.notna()&a.sp.notna()]
    for r in Parallel(4)(delayed(one)(x,a) for x in a.groupby('resort').y.sum().sort_values(ascending=False).index): print(r)
