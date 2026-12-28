import pandas as pd,numpy as np,warnings;warnings.filterwarnings('ignore')
from sklearn.ensemble import HistGradientBoostingClassifier as H
A=pd.concat([pd.read_parquet('feat.parquet'),pd.read_parquet('old/feat.parquet')]);A=A[(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)].copy()
A['b']=A.ratio>=20;A['mon']=(A.date//100)%100
F=['t','rh','fwater','elev','lat','lon','mon'];tr=A[A.w.isin([2025,2026])]
# leave-one-winter-out inside the tuning winters only; 2023-24 stays unscored
for r in(True,False):
    x=tr[tr.west==r];print('West' if r else 'East','base',round(x.b.mean(),2))
    for w in(2025,2026):
        a,b=x[x.w!=w],x[x.w==w]
        for fs in(['t'],['t','rh','fwater'],F):
            p=H(max_iter=80,max_depth=3,learning_rate=.06,min_samples_leaf=60).fit(a[fs],a.b).predict_proba(b[fs])[:,1]
            print(w,len(fs),{q:(round(b.b[p>=q].mean(),2),int((p>=q).sum())) for q in(.3,.4,.5,.6)})
    x=x[x.t<-6]
    print(x.groupby([pd.cut(x.t,[-30,-14,-10,-8,-6]),pd.cut(x.fwater,[0,.1,.2,.35,3])],observed=True).b.agg(['mean','size']).round(2).unstack().to_string())
    print('by measured snow',x.groupby(pd.cut(x.snow/25.4,[2,4,6,9,40])).b.agg(['mean','size']).round(2).T.to_string())
    print('median ratio t<-6',x.ratio.median(),'>=18',round((x.ratio>=18).mean(),2),'>=15',round((x.ratio>=15).mean(),2))
