import pandas as pd,numpy as np
from lib import W1,mix,MODELS
p=pd.read_csv('points.csv'); g=pd.read_parquet('obs/ghcn.parquet'); g=g[g.ELEMENT=='SNOW']; ix={a:i for i,a in enumerate(p.id)}; g=g[g.ID.isin(ix)]; g['i']=g.ID.map(ix); h=pd.to_numeric(g.OBS_TIME,errors='coerce').fillna(700); hr=(h//100+(h%100)/60).round(); z=np.where(p.lon.values[g.i]<-114.5,8,7)
end=pd.to_datetime(g.DATE.astype(str))+pd.to_timedelta(hr+z,unit='h'); u=(end-pd.Timedelta('24h')).astype('datetime64[s]').astype('int64').values; s=np.load('out/B_time.npy'); j=np.searchsorted(s,u); ok=j+24<len(s); ok[ok]=(s[j[ok]]==u[ok])&(s[j[ok]+24]-s[j[ok]]==86400); g=g[ok]; j=j[ok]; i=g.i.values; y=g.DATA_VALUE.values/25.4; R=np.full((len(g),11),np.nan)
for k,m in enumerate(MODELS):
    c=np.load(f'out/B_{m}.npy',mmap_mode='r')[2]; n=np.load(f'out/Bn_{m}.npy'); R[:,k]=np.where(n[i,j+24]-n[i,j]==24,c[i,j+24]-c[i,j],np.nan)
x=mix(R,W1); mo=pd.to_datetime(g.DATE.astype(str)).values; k=np.isfinite(x)&(np.isfinite(R).sum(1)>=8); y,x,i,mo=y[k],x[k],i[k],mo[k]; w=np.where(mo<np.datetime64('2025-07'),0,1); f=p.f.values; day=mo
def rep(t,q,F):
    Y,X,I,D=y[q],x[q],i[q],day[q]; c=X*F[I]; big=(Y>=6)|(X>=6); e,e0=abs(c-Y),abs(X-Y); u,ii=np.unique(D[big],return_inverse=True); A=np.bincount(ii,(e-e0)[big]); C=np.bincount(ii,e0[big]); r=np.random.default_rng(0).integers(0,len(u),(5000,len(u))); b=A[r].sum(1)/C[r].sum(1)*100
    t2=(e-e0)[big]; s=pd.Series(t2).groupby(I[big]).sum(); s=s[abs(s)>1e-9]
    print(f'{t:26s} n {len(Y)} | all {100*(e.mean()/e0.mean()-1):+5.1f}% | 6in+ {100*A.sum()/C.sum():+5.1f}% ({np.quantile(b,.025):+.1f} to {np.quantile(b,.975):+.1f}, lower in {(b<0).mean():.0%}) n {big.sum()} | total on all days {100*(X.sum()/Y.sum()-1):+.0f} -> {100*(c.sum()/Y.sum()-1):+.0f}%, on 6in+ days {100*(X[big].sum()/Y[big].sum()-1):+.0f} -> {100*(c[big].sum()/Y[big].sum()-1):+.0f}% | places better {(s<0).sum()} of {len(s)}')
for nm,cap in(('no limit (picked)',9),('extra: limit 25%',.25),('extra: limit 10%',.1)):
    F=np.clip(f,1/(1+cap),1+cap)
    for q,t in((1,'2025-26'),(0,'2024-25')): rep(nm+' '+t,w==q,F)
print('\nby place, 2025-26, days of 6 in or more measured or forecast'); q=(w==1)&((y>=6)|(x>=6))
d=pd.DataFrame(dict(n=1,meas=y,fc=x,new=x*f[i],e0=abs(x-y),e=abs(x*f[i]-y),i=i))[q].groupby('i').agg(n=('n','sum'),measured=('meas','sum'),forecast=('fc','sum'),corrected=('new','sum'),miss=('e0','mean'),miss_new=('e','mean')).round(1); d.insert(0,'name',p.name.values[d.index] if 0 else p['name'].values[d.index]); d['f']=f[d.index].round(2); print(d.sort_values('f').to_string(index=False))
print('\nafterwards: without Alta and Paradise, which had the most big days'); two=p.index[p['name'].isin(['ALTA','RAINIER PARADISE RS'])]; k=~np.isin(i,two)
for nm,cap in(('no limit',9),('limit 10%',.1)):
    F=np.clip(f,1/(1+cap),1+cap)
    for q,t in((1,'2025-26'),(0,'2024-25')): rep(nm+' '+t,(w==q)&k,F); rep('  only those two '+t,(w==q)&~k,F)
