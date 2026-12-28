# how close must a station be? borrowed factor from the ONE nearest station of similar height, by distance, fitted 24-25 scored 25-26
from sfit import *
import json
a=d[(d.win==0)&d.water.notna()&d.fw.notna()]; b=d[(d.win==1)&d.water.notna()&d.fw.notna()]
g=a.groupby('i')[['fw','water']].sum(); g=g[g.fw>50]; tot=g.water.sum()/g.fw.sum(); r=((g.water+60*tot)/(g.fw+60)/tot).clip(.4,2.5); k=r.index.values
D=np.hypot(XY[:,None,0]-XY[k][None,:,0],XY[:,None,1]-XY[k][None,:,1]); D[D<.3]=1e9; Z=np.abs(EL[:,None]-EL[k][None]); D2=np.where(Z<250,D,1e9); j=D2.argmin(1); near=D2.min(1); fac=1.08*r.values[j]**.75
own=pd.Series(np.log(r.values),index=k); 
for lo,hi in((0,5),(5,10),(10,16),(16,25),(25,50)):
    s=np.where((near>=lo)&(near<hi))[0]; q=b[b.i.isin(s)]; m0=abs(q.fw*1.08-q.water); m1=abs(q.fw*fac[q.i.values]-q.water); st=(q.water>=12.7)|(q.fw>=12.7); c=own.reindex(s).values; o=np.log(r.values[j[s]]); f=np.isfinite(c)
    print(f'{lo}-{hi} km: {len(s)} stations, miss {100*(m1.mean()/m0.mean()-1):+.1f}%, storm {100*(m1[st].mean()/m0[st].mean()-1):+.1f}%, factor correlation {np.corrcoef(c[f],o[f])[0,1]:.2f}')
# year to year steadiness of a station's own factor
h=b.groupby('i')[['fw','water']].sum(); h=h[h.fw>50]; r2=(h.water/h.fw); c=r.index.intersection(r2.index); print('own factor, winter to winter correlation',np.corrcoef(np.log(r[c]),np.log(r2[c]))[0,1].round(2))
