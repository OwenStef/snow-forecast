import pandas as pd,numpy as np
from fitw import *
d=pd.read_pickle('big/cv_winter.pkl'); d=d.sort_values(['k','day']); b=abs(d.A1-d.obs)
# days of record needed: learn on the first n days a station has, score on March only
mar=d.day>='2026-03-01'; g=d[~mar]
for n in(5,10,20,40,90):
    h=g.groupby('k').tail(n).groupby('k')[['obs','avg']].sum(); f=((h.obs+3*20*1.05)/(h.avg+3*20)); p=d.avg*d.k.map(f); m=mar&p.notna(); print(n,'days before March, one ratio per station: miss',abs(p-d.obs)[m].mean().round(2),'against A1',b[m].mean().round(2))
k=np.unique(d.k); D=np.hypot(XY[k][:,None,0]-XY[k][None,:,0],XY[k][:,None,1]-XY[k][None,:,1]); np.fill_diagonal(D,99); near=pd.Series(D.min(1),index=k); q=d.k.map(near)
for lo,hi in((1,3),(3,6),(6,12),(12,25),(25,60)):
    m=(q>=lo)&(q<hi); print(f'nearest station {lo}-{hi} mi: {d.k[m].nunique()} stations, borrowed {100*(abs(d["E near"]-d.obs)[m].mean()/b[m].mean()-1):+.1f}%, own past {100*(abs(d["own past"]-d.obs)[m].mean()/b[m].mean()-1):+.1f}%')
f=d.groupby('k')[['obs','avg']].sum(); r=np.log(f.obs/f.avg); t=T.loc[r.index]; print('spread of station factors',r.std().round(2),'; share explained by terrain (CV forest)'); 
from sklearn.ensemble import RandomForestRegressor as RF
from sklearn.model_selection import cross_val_score,GroupKFold
print('R2',cross_val_score(RF(300,min_samples_leaf=5,random_state=0,n_jobs=2),t[TER],r,groups=t.grp,cv=GroupKFold(5)).mean().round(3)); print(t[TER].corrwith(r,method='spearman').round(2).to_dict()); print(t.groupby('fam').size().to_dict(), np.exp(r.groupby(t.fam).median()).round(2).to_dict())
