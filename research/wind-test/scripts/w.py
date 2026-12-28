import pandas as pd,urllib.request,io,concurrent.futures as cf
c=pd.read_csv('cand.csv').drop_duplicates('id').set_index('id'); P=pd.read_csv('points.csv'); S=P[(P.kind=='station')&(P.net!='SNOTEL')]
J=[(n,list(g.id)[i:i+25],a,b) for n,g in S.groupby('net') for i in range(0,len(g),25) for a,b in [('2025-12-01','2026-01-01'),('2026-01-01','2026-02-01'),('2026-02-01','2026-03-01'),('2026-03-01','2026-04-01')]]
src=open('getobs.py').read(); f_src=src[src.index('def f(j):'):src.index('R={}\n')]; exec(f_src)
R={};fail=[]
import time
def F(j):
    for k in range(3):
        r=f(j)
        if r[1] is not None: return r,j
        time.sleep(5)
    return r,j
with cf.ThreadPoolExecutor(3) as e:
    for (n,d),j in e.map(F,J):
        if d is None: fail.append((n,j[2]))
        elif len(d): R.setdefault(n,[]).append(d)
print('failed',fail)
import os; os.makedirs('obs25',exist_ok=True)
for n,l in R.items(): d=pd.concat(l); d.to_csv(f'obs25/{n}.csv',index=False)
print({n:pd.concat(l).station.nunique() for n,l in R.items()})
