import numpy as np,pandas as pd
from lib import W1,W2,mix,boot,MODELS
R=np.load('out/R12.npy'); O=np.load('out/O12.npy'); nd,N=R.shape[:2]; MM=MODELS+['ncep_rrfs_conus']; days=pd.date_range('2026-09-26',periods=nd); ix={m:i for i,m in enumerate(MM)}
for L in(0,1,2):
    y=O[L:L+nd]; X=R[:,:,L]; W=W1 if L==0 else W2; have=np.isfinite(X[...,11])&np.isfinite(y)&(np.isfinite(X[...,:11]).sum(-1)>=(8 if L<2 else 7)); d,i=np.where(have); x=X[d,i]; yy=y[d,i]; ho=d>=(pd.Timestamp('2026-11-21')-days[0]).days
    def av(w): return mix(x,np.r_[W,w])
    b=av(0.); st=(yy>=12.7)|(b>=12.7); tr=~ho
    print(f'== day {L+1}: tuning {tr.sum()} check {ho.sum()} station-days, {len(np.unique(d[ho]))} check days')
    for m in('ncep_hrrr_conus','ncep_nbm_conus','ncep_rrfs_conus'):
        z=x[:,ix[m]]; g=np.isfinite(z)&ho; print(f'   {m:18s} alone, check: miss {abs(z-yy)[g].mean():.3f} (site avg {abs(b-yy)[g].mean():.3f})  storm {abs(z-yy)[g&st].mean():.2f} ({abs(b-yy)[g&st].mean():.2f})  bias {100*(z[g].sum()/yy[g].sum()-1):+.0f}%') if g.any() else print('  ',m,'none')
    c={w:abs(av(w)-yy)[tr].mean() for w in(0,.5,1,1.5,2,2.5,3,4,6)}; w=min(c,key=c.get); print('   tuning miss by weight',{k:round(float(v),3) for k,v in c.items()},'-> weight',w)
    a=av(w); e=(abs(a-yy)-abs(b-yy)); q=boot(e[ho],d[ho])/abs(b-yy)[ho].mean()*100; print(f'   CHECK with RRFS at {w}: {100*e[ho].mean()/abs(b-yy)[ho].mean():+.2f}% (95% {np.quantile(q,.025):+.2f} to {np.quantile(q,.975):+.2f}); storms {100*(abs(a-yy)[ho&st].mean()/abs(b-yy)[ho&st].mean()-1):+.2f}% n{(ho&st).sum()}; bias {100*(b[ho].sum()/yy[ho].sum()-1):+.1f} -> {100*(a[ho].sum()/yy[ho].sum()-1):+.1f}')
# own-station factor fitted on winter 24-25, on this fall as issued
f=np.load('out/fac_water.npz')
print('== station factors from winter 2024-25, on fall 2026 as issued')
for L in(0,1,2):
    y=O[L:L+nd]; W=W1 if L==0 else W2; X=R[:,:,L,:11]; ok=np.isfinite(y)&(np.isfinite(X).sum(-1)>=(8 if L<2 else 7)); d,i=np.where(ok); b=mix(X[d,i],W); yy=y[d,i]; st=(yy>=12.7)|(b>=12.7); s1=abs(b*1.08-yy)
    for n in('S0','S2 own','S3 borrowed near'): a=abs(b*f[n][i]-yy); q=boot(a-s1,d)/s1.mean()*100; print(f'   day {L+1} {n:18s} miss {a.mean():.3f} {100*(a.mean()/s1.mean()-1):+.1f}% ({np.quantile(q,.025):+.1f} to {np.quantile(q,.975):+.1f}) storm {100*(a[st].mean()/s1[st].mean()-1):+.1f}% bias {100*((b*f[n][i]).sum()/yy.sum()-1):+.0f}%')
