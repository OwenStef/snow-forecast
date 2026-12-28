# saves today's two forecasts at every station and ski area, daytime (6 AM to 6 PM) Dec 28-30
import numpy as np,pandas as pd,os
from score import *
from live import nd
t,v=nd(['today_YWUZ98.bin','today_YWUZ97.bin']); o=np.argsort(t,kind='stable'); rows=[]; used={}
for i,p in P.iterrows():
    for day in('2026-12-28','2026-12-29','2026-12-30'):
        a=window(day,p.tz); s=(t>=a)&(t<a+43200); w=a+3600*np.arange(1,13); C={}
        for m in M:
            for tag in('today12','today06'):
                f=f'fc/{m}_{tag}.npz'
                if not os.path.exists(f): continue
                z=np.load(f); tt=z['t'].copy()
                if len(tt)<10: continue
                tt=tt+((tt[1]-tt[0]) if m in SHIFT else 0); h=hourly(tt,z['v'][[i]],w)[0]
                if np.isfinite(h).sum()>=10: C[m]=round(float(np.nanmax(h))); used.setdefault(m,set()).add(pd.Timestamp(tt[0],unit='s').strftime('%m-%d %HZ first hour')); break
        rows.append(dict(id=p.id,name=p['name'],kind=p.kind,region=p.region,exposed=p.exposed if p.kind=='station' else '',day=day,nws=round(float(np.nanmax(v[s][:,i]))) if s.any() else None,avg=round(np.mean(list(C.values()))),**C))
d=pd.DataFrame(rows); d.to_csv('/mnt/project-files/wind-test/saved-2026-12-27/forecasts-dec28-30.csv',index=False); print(len(d),used); print(d[(d.region=='tahoe')&((d.kind=='area')|(d.exposed==True)|d.id.str.contains('SNTL'))].iloc[:,[1,5,6,7]].pivot(index='name',columns='day').to_string()); print(d[['nws','avg']].isna().sum().to_dict())
