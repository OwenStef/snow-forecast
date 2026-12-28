from ne2 import *; from allp import g as gw; from joblib import Parallel,delayed
from scipy.optimize import minimize
from pal import sg
print('\n=== SB')
S=pd.read_parquet('s7.parquet').replace({'resort':{}}); R=pd.read_parquet('s7r.parquet'); X=pd.concat([pd.read_parquet('feat3_st.parquet')[['resort','day','mean']],pd.read_parquet('feat3_run.parquet').query('lead==1')[['resort','day','mean']]]).drop_duplicates(['resort','day']).rename(columns={'mean':'x'}); X['day']=X.day.astype(str).str[:10]
XR=pd.read_parquet('feat3_run.parquet')[['resort','day','lead','mean']].rename(columns={'mean':'x'}); XR['day']=XR.day.astype(str).str[:10]; fo=lambda w,sd,k=10:(lambda u:np.random.default_rng(sd).permutation(len(u))[np.searchsorted(u,w)]%k)(np.unique(w))
def ft(q,L,sn=True,tau=1.5):   # chance = top * sg(k (gust - mid) + c * e)
    I=q.lift.map({l:i for i,l in enumerate(L)}).values; x=q.x.values; e=q.e.values; y=q.y.values; n=len(L)
    def f(t):
        T=sg(t[1]); a=x-t[3+I]*10; s=sg(t[0]*a+(t[2]*e if sn else 0)); p=np.clip(T*s,1e-5,1-1e-5); g=-(y/p-(1-y)/(1-p)); v=g*T*s*(1-s); m=t[3:]; mm=m-m.mean()
        return -(y*np.log(p)+(1-y)*np.log(1-p)).sum()+(mm**2).sum()/2/tau**2+(t[1]-1.2)**2+t[2]**2/8,np.r_[(v*a).sum(),(g*s*T*(1-T)).sum()+(t[1]-1.2)*2,((v*e).sum() if sn else 0)+t[2]/4,np.bincount(I,-v*t[0]*10,n)+mm/tau**2]
    t=minimize(f,np.r_[.2,1.2,.3,np.full(n,3.5)],jac=True,method='L-BFGS-B',bounds=[(.03,1),(-1,4),(-4,6)]+[(0,12)]*n).x; return t[0],sg(t[1]),t[2]*sn,dict(zip(L,t[3:]*10))
pp=lambda m,q:m[1]*sg(m[0]*(q.x-q.lift.map(m[3]))+m[2]*q.e).values
XR=pd.concat([XR[~XR.resort.isin(['stowe','sundayriver'])]]+[ahead(l).rename(columns={'x1':'x'}).assign(lead=l) for l in range(1,6)])
snow=lambda q:np.log1p(q.snow.clip(lower=0)); cold=lambda q:(32-q.lo)/18
ga=pd.read_pickle('neg1.pkl')
def go(r,which,E=snow):
    q=(ga[ga.resort==r].drop(columns=['wk','dec']) if r in('stowe','sundayriver') else gw[gw.resort==r].merge(X,on=['resort','day'])).merge(S,on=['resort','day']).dropna(subset=['x','snow','lo'])
    if which=='any': q=q.groupby('day').agg(n=('y','sum'),k=('y','size'),x=('x','first'),snow=('snow','first'),lo=('lo','first')).reset_index().query('k>=3'); q['y']=(q.n>=2).astype(int); q['lift']='ANY'
    q['e']=E(q); q['wk']=pd.to_datetime(q.day).dt.strftime('%G%V'); q['dec']=q.day>'2026-10'; h=q.groupby('lift').y.sum(); L=sorted(h[h>=(10 if which=='lifts' else 1)].index); q=q[q.lift.isin(L)].reset_index(drop=True)
    if len(L)==0 or q.y.sum()<8: return f'\n## {r} {which} too few holds {h.to_dict()}'
    y=q.y.values; O=[f'\n## {r} {which} holds {y.sum()}/{len(y)} Dec {y[q.dec].sum()}/{q.dec.sum()}']
    for sd in range(4):
        F=fo(q.wk.values,sd); a,b,u=np.zeros(len(q)),np.zeros(len(q)),np.zeros(len(q))
        for f in np.unique(F): i=F!=f; a[~i]=pp(ft(q[i],L),q[~i]); b[~i]=pp(ft(q[i],L,False),q[~i]); u[~i]=q.lift[~i].map(q[i].groupby('lift').y.mean())
        O.append(f'split {sd}: miss new {((a-y)**2).mean():.4f} gust {((b-y)**2).mean():.4f} usual {((u-y)**2).mean():.4f} | beats usual {boot((u-y)**2-(a-y)**2,q.wk.values):.3f} beats gust {boot((b-y)**2-(a-y)**2,q.wk.values):.3f} said {a.sum():.1f}')
        if sd==0 and which=='lifts':
            for l in L: i=(q.lift==l).values; O.append(f'  {l}: {y[i].sum()}/{i.sum()} said {a[i].sum():.1f} beats usual {boot((u[i]-y[i])**2-(a[i]-y[i])**2,q.wk.values[i]):.3f} gust {boot((b[i]-y[i])**2-(a[i]-y[i])**2,q.wk.values[i]):.2f}')
    t=q[~q.dec]; m=ft(t,L); us=t.groupby('lift').y.mean(); z=q[q.dec]; e=pp(m,z); O.append(f'Dec (tuned on last winter) said {e.sum():.1f}/{z.y.sum()} miss {((e-z.y)**2).mean():.4f} usual {((z.lift.map(us)-z.y)**2).mean():.4f}')
    for l in range(1,6):
        zz=z.drop(columns=['x','snow','lo','e']).merge(XR[(XR.resort==r)&(XR.lead==l)][['day','x']],on='day').merge(R[(R.resort==r)&(R.lead==l)][['day','snow','lo']],on='day').dropna(subset=['x','snow']); zz['e']=E(zz); e=pp(m,zz); O.append(f'  {l} days ahead {len(zz)}: said {e.sum():.1f}/{zz.y.sum()} miss {((e-zz.y)**2).mean():.4f} usual {((zz.lift.map(us)-zz.y)**2).mean():.4f}')
    m=ft(q,L); O.append(f'FINAL k {m[0]:.3f} top {m[1]:.3f} extra {m[2]:.2f} '+str({k:round(float(v),1) for k,v in m[3].items()})); return '\n'.join(O)
if __name__=='__main__':
    r='kirkwood'; q=gw[gw.resort==r].merge(X,on=['resort','day']).merge(S,on=['resort','day']).dropna(subset=['x','snow']); q['e']=snow(q); L=sorted((lambda h:h[h>=10].index)(q.groupby('lift').y.sum())); print(q.groupby('lift').y.agg(['sum','size']).T.to_string()); print(go(r,'lifts'))
    q=q[q.lift.isin(L)]; t=q[q.day<'2026-10']; m=ft(t,L)
    for l in L:
        z=q[(q.day>'2026-10')&(q.lift==l)]; u=t[t.lift==l].y.mean(); o=[]
        for k in range(1,6): w=z.drop(columns=['x','snow','lo','e']).merge(XR[(XR.resort==r)&(XR.lead==k)][['day','x']],on='day').merge(R[(R.resort==r)&(R.lead==k)][['day','snow']],on='day').dropna(); w['e']=snow(w); p=pp(m,w); o.append((k,round(p.sum(),1),round(((p-w.y)**2).mean(),3),round(((u-w.y)**2).mean(),3)))
        print(l,z.y.sum(),'/',len(z),o)
    d=gw[gw.resort==r].merge(X,on=['resort','day']).merge(S,on=['resort','day']).dropna(subset=['x','snow']).groupby('day').agg(n=('y','sum'),k=('y','size'),x=('x','first'),snow=('snow','first')).reset_index().query('k>=3').reset_index(drop=True); d['y']=(d.n>=2).astype(int); d['lift']='A'; d['e']=snow(d); F=fo(pd.to_datetime(d.day).dt.strftime('%G%V').values,0); p=np.zeros(len(d))
    for f in np.unique(F): i=F!=f; p[~i]=pp(ft(d[i],['A']),d[~i])
    print(d.day.min(),len(d),d.y.sum(),[(n,int(d.y[c].sum()),int(c.sum())) for n,c in(('<10',p<.095),('10-30',(p>=.095)&(p<.3)),('30-50',(p>=.3)&(p<.5)),('50+',p>=.5))]); print(ft(d,['A']))
