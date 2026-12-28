# Held-out test abroad: does re-weighting or scaling beat the equal 9-model average? Leave one week out (1 day gap) .
import numpy as np
from sc2 import *
rng=np.random.default_rng(0)
for nm,reg,sh in(('Hokkaido',O.region=='hokkaido',-9),('Honshu',O.region=='honshu',-9),('Austria',O.net=='austria',-18)):
  for hi in(0,1):
    o=O[reg]
    if hi: o=o[LE[o.k.values]>=np.quantile(LE[o.k.unique()],.5)]
    for l in(1,2,3,4):
        X=np.array([fc(m,o,sh,l) for m in M]);u=np.isfinite(X).mean(1)>.6;X=X[u];q=np.isfinite(X).all(0);X=X[:,q];y=o.v.values[q];di=o.di.values[q];wk=di//7;n=len(X);eq=X.mean(0)
        P_={k:np.zeros(len(y)) for k in('scale','wts','best4')}
        for w in np.unique(wk):
            te=wk==w;tr=(di<w*7-1)|(di>w*7+7);A,b=X[:,tr],y[tr];e=eq[tr]
            c=np.linspace(.5,2,61);s=c[np.argmin([abs(e*a-b).sum() for a in c])]
            P_['scale'][te]=eq[te]*s
            er=abs(A*(b.sum()/A.sum(1))[:,None]-b).sum(1);v=er**-3.;v/=v.sum();P_['wts'][te]=v@X[:,te]
            t=np.argsort(er)[:4];P_['best4'][te]=X[t][:,te].mean(0)
        W=np.unique(wk);E=lambda f:np.array([abs(f-y)[wk==w].sum() for w in W]);e0=E(eq);big=y>=20;out=[]
        for k,f in P_.items():
            e1=E(f);i=rng.integers(0,len(W),(2000,len(W)));d=(e1[i].sum(1)/e0[i].sum(1)-1)*100
            bg=(abs(f-y)[big].sum()/abs(eq-y)[big].sum()-1)*100
            out.append(f'{k} {100*(e1.sum()/e0.sum()-1):+.1f}% [{np.quantile(d,.025):+.1f},{np.quantile(d,.975):+.1f}] big {bg:+.1f}%')
        print(nm,'upper half' if hi else 'all',f'day {l} n {len(y)} big {big.sum()} |',' | '.join(out))
