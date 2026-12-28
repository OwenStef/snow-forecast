import pandas as pd,numpy as np
A=pd.read_parquet('feat.parquet');A=A[(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)].copy()
N=['wet','dense','soft','light']
def word(t):return np.where(t>0,0,np.where(t>-3,1,np.where(t>-6,2,3)))
def show(x,lab):
    g=x.groupby('k').ratio.agg(n='size',med='median',q25=lambda r:r.quantile(.25),q75=lambda r:r.quantile(.75),heavy=lambda r:(r<9).mean(),mid=lambda r:r.between(9,15).mean(),light=lambda r:(r>15).mean(),blower=lambda r:(r>=20).mean(),cement=lambda r:(r<=7).mean());g.index=[N[i] for i in g.index];print(lab);print(g.round(2).to_string())
A['k']=word(A.t)
for w in(2025,2026,2027):
    for r in(True,False):
        show(A[(A.w==w)&(A.west==r)],f'== {w} {"West" if r else "East"}')
for s in(['CA','NV'],['WA','OR'],['UT'],['CO','WY','MT','ID'],['AZ','NM']):show(A[(A.w>=2026)&A.state.isin(s)],f'check+bonus {s}')
A['d']=pd.to_datetime(A.date.astype(str));B=A[['id','d','ratio','k','t','w','west']];m=B.merge(B.assign(d=B.d-pd.Timedelta(days=1)),on=['id','d'],suffixes=('','2'));m=m[m.k!=m.k2]
for w in(2025,2026):
    for r in(True,False):
        q=m[(m.w==w)&(m.west==r)];ok=((q.ratio2>q.ratio)==(q.k2>q.k));two=q[abs(q.k2-q.k)>=2];print('change',w,r,len(q),round(ok.mean(),3),'two steps',len(two),round(((two.ratio2>two.ratio)==(two.k2>two.k)).mean(),3))
rng=np.random.default_rng(1)
for sd in(1,2,3):
    X=A[A.w==2026].copy();X['k']=word(X.t+rng.normal(0,sd,len(X)));show(X[X.west],f'noise {sd}C, West 2026')
