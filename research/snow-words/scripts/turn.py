import pandas as pd,numpy as np
h=lambda x:np.maximum(0,x)
for f,ws in(('/tmp/w/lowold/feat.parquet',(2024,)),('/tmp/w/low/feat.parquet',(2025,2026))):
  A=pd.read_parquet(f);A=A[(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)].copy();t=A.t.clip(-16,2.5)
  A['m']=np.exp(2.9164+.02*t-.0704*h(t+8)-.2228*h(t+1)-.1948*np.log(A.fwater.clip(.08,1.2)/.3));A['k']=np.digitize(A.m,[9,12,15]);A['d']=pd.to_datetime(A.date.astype(str))
  B=A[['id','d','ratio','k','w','west']];m=B.merge(B.assign(d=B.d-pd.Timedelta(days=1)),on=['id','d'],suffixes=('','2'));m=m[abs(m.k2-m.k)>=2]
  for w in ws:
    for r in(True,False):q=m[(m.w==w)&(m.west==r)];print(w,r,len(q),round(((q.ratio2>q.ratio)==(q.k2>q.k)).mean(),2))
