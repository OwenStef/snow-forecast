import numpy as np,pandas as pd
from feat3 import *
D={(GU,m):(lambda z:(z['t'],z['v']))(np.load(f'l3_{GU}/{REN.get(m,m)}_st26.npz')) for m in MG}
f=rows(D,[str(d.date()) for d in pd.date_range('2026-09-30','2026-12-26')],0); f.to_parquet('feat3_st26.parquet')
r=pd.read_parquet('feat3_run.parquet'); 
for l in range(1,6):
    x=r[r.lead==l].merge(f[['resort','day','mean','avg']],on=['resort','day'],suffixes=('','0')).dropna(subset=['mean','mean0'])
    for c in('mean','avg'): b,a=np.polyfit(x[c],x[c+'0'],1); e=x[c+'0']-a-b*x[c]; hi=x[c]>x[c].quantile(.8); print(l,c,len(x),f'bias {x[c].mean()-x[c+"0"].mean():.2f} a {a:.2f} b {b:.3f} resid sd {e.std():.2f} (windy fifth {e[hi].std():.2f}, mean {e[hi].mean():.2f}) corr {x[c].corr(x[c+"0"]):.3f}')
