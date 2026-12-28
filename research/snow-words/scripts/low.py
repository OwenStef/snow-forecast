import pandas as pd,numpy as np
def go(ys,a,b,pts,out):
    p=pd.read_csv(pts);L=[]
    for y in ys:
        d=pd.read_csv(f'ghcn/{y}.csv',names=['id','date','el','v','t'],dtype={'t':'str'});d=d[d.id.isin(p.id)&((d.date//100)%100).isin([11,12,1,2,3,4])]
        s=d[d.el=='SNOW'].set_index(['id','date']).v.rename('snow');q=d[d.el=='PRCP'].set_index(['id','date']);L.append(pd.concat([s,q.v.rename('prcp'),q.t.rename('time')],axis=1,join='inner').reset_index())
    o=pd.concat(L);o=o[(o.date>=a)&(o.date<=b)&(o.snow>=25)&(o.prcp>=8)];o['w']=np.where((o.date//100)%100>6,o.date//10000+1,o.date//10000);o['ratio']=o.snow/(o.prcp/10)
    o['time']=o.time.fillna('0700');o=o[o.time.between('0500','0900')].merge(p,on='id');o.to_parquet(out);print(len(o))
go((2024,2025,2026),20241101,20261231,'points.csv','low/obs.parquet');go((2023,2024),20231101,20240430,'old/points.csv','lowold/obs.parquet')
