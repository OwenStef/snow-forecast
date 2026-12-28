import pandas as pd,numpy as np
A=pd.read_parquet('low/feat.parquet');A=A[(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)];A['b']=A.ratio>=20
for r in(True,False):
  for w in(2025,2026):
    x=A[(A.west==r)&(A.w==w)&(A.t<-6)]
    print('West' if r else 'East',w,len(x));print(x.groupby([pd.cut(x.t,[-30,-14,-10,-8,-6]),pd.cut(x.fwater,[0,.1,.15,.2,.35,3])],observed=True).b.agg(['mean','size']).round(2).unstack().to_string())
    print(' rh',x.groupby(pd.cut(x.rh,[0,75,80,85,90,100]),observed=True).b.agg(['mean','size']).round(2).T.to_string())
