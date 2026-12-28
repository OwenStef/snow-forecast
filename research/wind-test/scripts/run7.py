from cap import *; from sklearn.ensemble import HistGradientBoostingClassifier as H
d=pd.read_parquet('t3.parquet'); t=d[~d.live&d.nwgust.notna()&d.nwspd.notna()&d.w700.notna()&d.nu.notna()].reset_index(drop=True); A5=t.resort.isin(CUT); print(len(t),t.y.sum(),t.groupby('win').y.agg(['size','sum']).T.to_dict())
t['ne']=t.nwgust*t.nu; t['nn']=t.nwgust*t.nv; t['me']=t['mean']*t.u; t['mn']=t['mean']*t.v
W=lowo(t,Warn); M=lowo(t,lambda:Cap(['mean'],2))
def rep(n,p): print(f'{n:22s} {1e3*br(t,p):6.1f} five {1e3*br(t[A5],p[A5]):6.1f} beats mean {boot(t,p,M):.2f} five {boot(t[A5],p[A5],M[A5]):.2f}',{r[:4]:round(1e3*br(t[t.resort==r],p[t.resort==r]),1) for r in CUT},flush=True)
rep('warning',W); rep('mean',M)
for n,c in {'nws gust':['nwgust'],'nws speed':['nwspd'],'mean+nws gust':['mean','nwgust'],'mean+nws speed':['mean','nwspd'],'mean+nws dir':['mean','ne','nn'],'mean+700 dir':['mean','me','mn'],'mean+700':['mean','w700'],'mean+speed':['mean','spd'],'mean+spread':['mean','sd']}.items(): rep(n,lowo(t,lambda:Cap(c,2)))
class GB:
    F=['avg','mean','spd','hrs30','sd','hi','lo','w700','u','v','nwgust','nwspd','nu','nv','base']+[c for c in t if c.startswith('g_')]
    def fit(s,d): s.b=Base().fit(d); s.m=[H(max_iter=60,max_depth=3,learning_rate=.06,min_samples_leaf=25,l2_regularization=5,max_features=.4,random_state=k).fit(s.X(d),d.y) for k in range(5)]; return s
    def X(s,d): return d.assign(base=s.b.p(d))[s.F].astype(float)
    def p(s,d): return np.mean([m.predict_proba(s.X(d))[:,1] for m in s.m],0)
T=lowo(t,GB); rep('trees, everything',T); rep('trees+curve average',(T+M)/2)
# measured crest wind at Palisades: how good could it get
z=t[(t.resort=='palisades')&t.crest.notna()].reset_index(drop=True); a=lowo(z,lambda:Cap(['crest'],2)); b=lowo(z,lambda:Cap(['mean'],2)); print('Palisades 23-25: measured crest gust',round(1e3*br(z,a),1),'our forecast',round(1e3*br(z,b),1),len(z))
