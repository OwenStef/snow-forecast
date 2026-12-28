import numpy as np,pandas as pd
from build import MODELS
T=np.load('out/B_time.npy'); pos=pd.Series(np.arange(len(T)),index=pd.to_datetime(T,unit='s'))
o=pd.read_parquet('obs/days.parquet'); o['start']=o.start.dt.round('h'); W=((o.start>='2024-10-31')&(o.start<'2025-05-01'))|((o.start>='2025-10-31')&(o.start<'2026-05-01')); o=o[W].reset_index(drop=True)
C={m:np.load(f'out/B_{m}.npy',mmap_mode='r') for m in MODELS}; NN={m:np.load(f'out/Bn_{m}.npy') for m in MODELS}
# 1. reading hour where the record does not say: the shift that best matches the equal average (all models alike)
eq=sum(np.asarray(C[m][0]).astype('f8') for m in MODELS if 'aifs' not in m and 'nbm' not in m and 'hrrr' not in m)/8
u=o[~o.known]; j=pos.reindex(u.start).values.astype(int); best={}; KS=[-12,-6,0,6,12,18,24]
F=np.stack([eq[u.i.values,j+k+24]-eq[u.i.values,j+k] for k in KS],1); w=np.sqrt(u.water.values.clip(0)); D=pd.DataFrame(np.sqrt(F.clip(0)),columns=KS); D['w']=w; D['i']=u.i.values; D=D.dropna()
r=D.groupby('i').apply(lambda x:pd.Series({k:np.corrcoef(x[k],x.w)[0,1] if len(x)>60 and (x.w>1).sum()>=15 else np.nan for k in KS})); q=r.dropna(); s=q.idxmax(1).astype(int); mx=q.max(1); keep=mx>.5
p=pd.read_csv('points.csv'); cc=p.id.str[:3].where(p.id.str[:2].isin(['US']),p.id.str[:2]); print(pd.crosstab(cc[s.index].values,s.values)); print('dropped, poor match',(~keep).sum(),'median r',round(mx.median(),2)); s[keep].rename('k').rename_axis('i').to_csv('out/shift.csv')
o=o[o.known|o.i.isin(s[keep].index)].reset_index(drop=True); m=~o.known; o.loc[m,'start']+=pd.to_timedelta(o.i[m].map(s),unit='h'); j=pos.reindex(o.start).values; ok=~np.isnan(j); o=o[ok].reset_index(drop=True); j=j[ok].astype(int); i=o.i.values
R=np.full((len(o),len(MODELS),3),np.nan,'f4')
for k,m in enumerate(MODELS):
    c=C[m]; a=np.stack([np.asarray(c[v])[i,j+24]-np.asarray(c[v])[i,j] for v in range(3)],1); n=NN[m][i,j+24]-NN[m][i,j]; a[n<24]=np.nan; R[:,k]=a
np.save('out/RB.npy',R); o.to_parquet('out/oB.parquet'); print(R.shape,[(m[:12],round(float(np.nanmean(R[:,k,0])),2),round(float(np.isfinite(R[:,k,0]).mean()),2)) for k,m in enumerate(MODELS)],o.water.mean())
