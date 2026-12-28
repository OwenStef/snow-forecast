import pandas as pd,numpy as np,sys
A=pd.read_parquet(sys.argv[1]);W=int(sys.argv[2]);A=A[(A.w==W)&(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)].copy()
N=['wet','dense','soft','light'];A['k']=np.where(A.t>0,0,np.where(A.t>-3,1,np.where(A.t>-6,2,3)))
def show(x,l):
    g=x.groupby('k').ratio.agg(n='size',med='median',q25=lambda r:r.quantile(.25),q75=lambda r:r.quantile(.75),denser12=lambda r:(r<12).mean(),lighter12=lambda r:(r>=12).mean(),heavy=lambda r:(r<9).mean(),light=lambda r:(r>15).mean(),blower=lambda r:(r>=20).mean());g.index=[N[i] for i in g.index];print(l);print(g.round(2).to_string())
for r in(True,False):show(A[A.west==r],f'{W} '+('West' if r else 'East'))
show(A[A.state.isin(['CA','NV'])],'CA NV');show(A[A.state.isin(['WA','OR'])],'WA OR')
A['d']=pd.to_datetime(A.date.astype(str));B=A[['id','d','ratio','k','west']];m=B.merge(B.assign(d=B.d-pd.Timedelta(days=1)),on=['id','d'],suffixes=('','2'));m=m[abs(m.k2-m.k)>=2]
for r in(True,False):q=m[m.west==r];print('two-step change',r,len(q),round(((q.ratio2>q.ratio)==(q.k2>q.k)).mean(),2))
