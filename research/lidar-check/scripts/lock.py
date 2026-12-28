# the fixed corrections on the locked half of winters 2024-25 and 2025-26, read once
import json,numpy as np,fix
from cand import load
import cand
d,az=load('rows_all.npz');C=json.load(open('cand.json'));T={k:v[(d['win']>=2024)&(d['half']==1)&(d['tree']<.1)] for k,v in d.items()}
big=np.isin(T['fl'],[f for f in np.unique(T['fl']) if T['obs'][T['fl']==f].mean()>40]);T={k:v[big] for k,v in T.items()};s=fix.score(T,T['mod']);print('flights over 40 cm:',len(s),'miss %, pattern miss %, r, bias %');print('as is',s.mean(0).round(2),'flat',fix.score(T,T['flat']).mean(0).round(2))
rng=np.random.default_rng(0);B=np.unique(T['block'])
for n,c in C.items():
    p=T['mod']*np.exp(np.clip(fix.X(T,c['S'])@np.array(c['b']),-2,2));q=fix.score(T,p);df=q[:,1]-s[:,1];bs=[]
    for _ in range(200):
        W=np.bincount(rng.integers(0,len(B),len(B)),minlength=len(B));w=W[np.searchsorted(B,T['block'])].astype(float);x=[]
        for f in np.unique(T['fl']):
            i=T['fl']==f;v=w[i];o=T['obs'][i];M=lambda a:(a*v).sum()/v.sum();e=lambda a:M(np.abs(a-M(a)-o+M(o)))/M(o)*100;x.append(e(p[i])-e(T['mod'][i]))
        bs.append(np.mean(x))
    print(f'{n:18s}',q.mean(0).round(2),'pattern change %.2f [%.2f %.2f], better on %d of %d flights'%(df.mean(),*np.percentile(bs,[2.5,97.5]),(df<0).sum(),len(df)))
