import pandas as pd,numpy as np
from lib import W1,W2,mix,boot
n=pd.read_csv('ski_near.csv'); p=pd.read_csv('points.csv'); s=set(n[(n.km<3.3)&~n.region.str.startswith('bc-')].id); k=np.array([i for i,a in enumerate(p.id) if a in s]); f=np.load('out/fac_water.npz')['S2 own']
d=pd.read_parquet('out/sb.parquet'); b=d[(d.start>='2025-07')&d.i.isin(k)&d.water.notna()&d.fw.notna()&(d.nm>=8)]
def rep(t,y,x,i,day):
    a,c=abs(x*f[i]-y),abs(x-y); st=(y>=12.7)|(x>=12.7); q=boot(a-c,day)/c.mean()*100; u=pd.DataFrame(dict(i=i,a=a,c=c)).groupby('i').mean(); print(f'{t}: {len(k)} stations, n {len(y)}, miss {100*(a.mean()/c.mean()-1):+.1f}% ({np.quantile(q,.025):+.1f} to {np.quantile(q,.975):+.1f}), storm days {100*(a[st].mean()/c[st].mean()-1):+.1f}% ({st.sum()}), total {100*(x.sum()/y.sum()-1):+.0f}% -> {100*((x*f[i]).sum()/y.sum()-1):+.0f}%, better at {(u.a<u.c).sum()} of {len(u)}')
rep('winter 2025-26, against today',b.water.values,b.fw.values,b.i.values,b.start.dt.floor('D').values)
R=np.load('out/R12.npy'); O=np.load('out/O12.npy'); nd=R.shape[0]
for L in(0,1,2):
    y=O[L:L+nd][:,k]; X=R[:,k,L,:11]; dd,i=np.where(np.isfinite(y)&(np.isfinite(X).sum(-1)>=7)); rep(f'fall 2026 as issued, day {L+1}',y[dd,i],mix(X[dd,i],W1 if L==0 else W2),k[i],dd)
