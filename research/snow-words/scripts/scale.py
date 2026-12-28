import pandas as pd,numpy as np,warnings,json;warnings.filterwarnings('ignore')
from sklearn.linear_model import QuantileRegressor as Q
def ld(f):
    A=pd.read_parquet(f);return A[(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)].copy()
A=ld('low/feat.parquet');B=ld('lowold/feat.parquet');B=B[B.w==2024];C=A[A.w==2027];A=A[A.w<2027]
h=lambda x:np.maximum(0,x)
def X(d,w=True):
    t=d.t.clip(-16,2.5);c=[t,h(t+8),h(t+1)]
    if w:l=np.log(d.fwater.clip(.08,1.2)/.3);c+=[l]
    return np.column_stack(c)
S=A.sample(9000,random_state=3,weights=np.where(A.west,1/A.west.sum(),1/(~A.west).sum()))
M={}
for w in(False,True):
    for q in(.25,.5,.75):M[w,q]=Q(quantile=q,alpha=0,solver='highs').fit(X(S,w),np.log(S.ratio))
pin=lambda y,p,q:np.mean(np.maximum(q*(y-p),(q-1)*(y-p)))
for q in(.25,.5,.75):print(q,'a',round(M[True,q].intercept_,4),'b',M[True,q].coef_.round(4).tolist())
def ev(D,l):
  for r in(True,False):
    d=D[D.west==r].copy()
    if len(d)<150:continue
    y=np.log(d.ratio);lo,m,hi=[M[True,q].predict(X(d)) for q in(.25,.5,.75)]
    print(l,'West' if r else 'East',len(d),'in band',round(((y>=lo)&(y<=hi)).mean(),2),'below',round((y<lo).mean(),2),'loss t only',round(pin(y,M[False,.5].predict(X(d,False)),.5),4),'with water',round(pin(y,m,.5),4),'flat',round(pin(y,np.log(S.ratio.median()),.5),4))
    d['k']=np.digitize(np.exp(m),[9,12,15]);g=d.groupby('k').ratio;print(pd.DataFrame(dict(n=g.size(),med=g.median(),denser12=g.apply(lambda s:(s<12).mean()),light=g.apply(lambda s:(s>15).mean()),heavy=g.apply(lambda s:(s<9).mean()),blower=g.apply(lambda s:(s>=20).mean()))).round(2).to_string())
    for c in(15,16,17,18):z=np.exp(m)>=c;print('  mid>=',c,'n',z.sum(),'blower',round((d.ratio[z]>=20).mean(),2),'else',round((d.ratio[~z]>=20).mean(),2))
import sys
for y in(2025,2026):ev(A[A.w==y],f'fit {y}')
if len(sys.argv)>1:ev(B,'CHECK 2024');ev(C,'fall 2026');s=B[B.state.isin(['CA','NV'])];k=np.exp(M[True,.5].predict(X(s)))<9;print('CA NV wet',k.sum(),'under 9',round((s.ratio[k]<9).mean(),2),'under 12',round((s.ratio[k]<12).mean(),2))
