from sb2 import *; from allp import D
from sklearn.ensemble import HistGradientBoostingClassifier as H
print('\n=== ML'); fx=pd.read_parquet('fx.parquet').drop(columns=['x']); d=D[['resort','day','x','y','wk','dec']].merge(fx,on=['resort','day']).dropna(subset=['x','snow24']); d=pd.concat([d]).reset_index(drop=True); d['lift']=d.resort; d['e']=np.log1p(d.snow24.clip(lower=0)); L=sorted(d.lift.unique()); y=d.y.values; w=d.wk.values; print(len(d),y.sum(),len(L))
C=['x','op','mx','am','pm','sd','nbm','hrr','tmin','tmean','snday','snow24','rain','snow72','prev']; lo=lambda p:np.log(p/(1-p))
def one(tr,te,sd):
    F=fo(tr.wk.values,sd+9,5); z=np.zeros(len(tr))
    for f in np.unique(F): i=F!=f; z[~i]=pp(ft(tr[i],L),tr[~i])
    b=pp(ft(tr,L),te); m=H(max_iter=60,learning_rate=.05,max_depth=3,min_samples_leaf=40,l2_regularization=5,random_state=sd).fit(np.c_[tr[C].astype(float),lo(z.clip(.003,.9))],tr.y); return b,m.predict_proba(np.c_[te[C].astype(float),lo(b.clip(.003,.9))])[:,1]
def run(sd):
    F=fo(w,sd,8); a,b=np.zeros(len(d)),np.zeros(len(d))
    for f in np.unique(F): i=F!=f; b[~i],a[~i]=one(d[i],d[~i],sd)
    return f'{sd}: trees {((a-y)**2).mean():.4f} curve+snow {((b-y)**2).mean():.4f} trees better {boot((b-y)**2-(a-y)**2,w):.3f} average of both {boot((b-y)**2-((a+b)/2-y)**2,w):.3f}'
for o in Parallel(4)(delayed(run)(s) for s in range(4)): print(o)
t=d[d.day<'2026-10']; z=d[d.day>'2026-10']; b,a=one(t,z,0); print('Dec trees',((a-z.y)**2).mean().round(4),'curve',((b-z.y)**2).mean().round(4),'said',a.sum().round(1),b.sum().round(1),z.y.sum())
