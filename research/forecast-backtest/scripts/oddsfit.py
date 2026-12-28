from lib import *
from scipy.special import ndtr
from scipy.optimize import minimize
import warnings,sys; warnings.filterwarnings('ignore')
z=pd.read_parquet('out/odds2.parquet'); Q=np.load('out/odds2Q.npy').astype('f8'); TH=(1,6,12); PC=['p1','p6','p12']
def prob(q,t,k,x):
    if k=='share': return ndtr((q-t)/np.maximum(x[0]*q,1e-6)).mean(1)
    if k=='fixed+limit': return ndtr((q-t)/(x[0]+x[1]*t)).mean(1)
    return ndtr((x[1]*q-t)/np.maximum(x[0]*x[1]*q,1e-6)).mean(1)
hit=lambda y,t:(y>=t-.01).astype(float)
part=dict(fit=(z.d<'2026-11-21')&(z.d>='2026-10-01'),c1=z.d>='2026-11-23',c2=z.d<'2026-05-01'); main=z.L.isin([2,5]); KN=('pillow','inches')
def brier(ix,k=None,x=None): # per amount, against the odds as they are
    y=z.y.values[ix]; return np.array([((( prob(Q[ix],t,k,x) if k else z[c].values[ix])-hit(y,t))**2).mean() for t,c in zip(TH,PC)])
sets=[np.where(part['fit']&main&(z.kind==k))[0] for k in KN]; r=np.random.default_rng(0); sub=[np.sort(r.permutation(s)[:25000]) for s in sets]; b0=[brier(s) for s in sub]
def loss(k,x): return np.mean([(brier(s,k,x)/b).mean() for s,b in zip(sub,b0)]) # each kind and amount counts equally
res={}
for k,x0 in (('share',[.4]),('fixed+limit',[.3,.2]),('share+factor',[.4,1.05])):
    m=minimize(lambda x:loss(k,np.abs(x)+1e-3),x0,method='Nelder-Mead',options=dict(xatol=.005,fatol=1e-4,maxiter=60)); res[k]=(m.fun,np.round(np.abs(m.x)+1e-3,3).tolist()); print(k,round((m.fun-1)*100,2),'%',res[k][1])
best=min(v[0] for v in res.values()); pick=next(k for k in ('share','fixed+limit','share+factor') if res[k][0]<=best+.005); x=res[pick][1]; print('PICK',pick,x)
if len(sys.argv)>1:
    for c in ('c1','c2'):
        both=[]
        print('\n==',c)
        for k in KN:
            ix=np.where(part[c]&main&(z.kind==k))[0]; d=z.d.values[ix]; y=z.y.values[ix]; b=brier(ix); n=brier(ix,pick,x); g=z.iloc[ix]; big=g[g.y>=6].groupby('d').i.nunique(); print(k,'rows',len(ix),'days with 6 in at 3+ places',int((big>=3).sum()),'change by amount %',np.round((n/b-1)*100,1),'together (each amount equal) %',round(((n/b).mean()-1)*100,2),'plain sum %',round((n.sum()/b.sum()-1)*100,2))
            e=sum(((prob(Q[ix],t,pick,x)-hit(y,t))**2-(z[q].values[ix]-hit(y,t))**2)/b[j]/3 for j,(t,q) in enumerate(zip(TH,PC))); both.append((e,d))
            for t,q in zip(TH,PC):
                p0=z[q].values[ix]; p1=prob(Q[ix],t,pick,x); h=hit(y,t); lo=(p0>=.05)&(p0<=.4); mid=(p0>.4)&(p0<.8); hi=p0>=.8; dry=z.wet.values[ix]<.05; f=lambda m:f'{p0[m].mean():.2f}>{p1[m].mean():.2f} was {h[m].mean():.2f} (n {m.sum()})' if m.sum() else '-'; lo1=(p1>=.05)&(p1<=.4)
                print(f'  {t} in: 5-40%: {f(lo)} | 40-80: {f(mid)} | 80+: {f(hi)} | dry runs {f(dry)} max {p1[dry].max():.2f} | new 5-40 bin said {p1[lo1].mean():.2f} was {h[lo1].mean():.2f}')
        days=np.unique(np.concatenate([b[1] for b in both])); S=[pd.Series(e).groupby(d).agg(['sum','size']).reindex(days).fillna(0).values for e,d in both]; rg=np.random.default_rng(1).integers(0,len(days),(2000,len(days))); bb=np.mean([s[rg,0].sum(1)/s[rg,1].sum(1) for s in S],0)*100; print('both kinds, 90% range',np.round(np.quantile(bb,[.05,.95]),2))
    for L in (1,3):
        ix=np.where((z.d>='2026-11-23')&(z.L==L))[0]; print('day',L,'late autumn, by amount %',np.round((brier(ix,pick,x)/brier(ix)-1)*100,1))
