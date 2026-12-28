import numpy as np,pandas as pd
o=pd.read_parquet('night/obs.parquet');p=pd.read_csv('night/points.csv');z=np.load('night/fc/ecmwf_ifs025.npz');t=z['t']//3600;E=z['E'].copy();E[E<=-999]=0
o['h']=(pd.to_datetime(o.valid).astype('datetime64[s]').astype('int64')//3600+1);o['f']=pd.to_numeric(o.tmpf,errors='coerce')
C={'CLR':0,'SKC':0,'NCD':0,'FEW':.19,'SCT':.44,'BKN':.75,'OVC':1,'VV ':1,'VV':1}
o['c']=o[['skyc1','skyc2','skyc3']].apply(lambda s:s.astype(str).str.strip().map(C)).max(axis=1)
R=[]
for i,q in p.iterrows():
    off={'CA':8,'NV':8,'WA':8,'OR':8}.get(q.state,7);x=o[o.station==q.id].groupby('h')[['f','c']].mean()
    F=(z['temperature_2m'][i]-.0065*(q.elev-E[i]))*1.8+32;K=z['cloud_cover'][i]
    for d in pd.date_range('2026-02-16','2026-04-29'):
        b=int(d.timestamp()//3600)+off;day=np.arange(b+10,b+18);n=np.arange(b+18,b+31);g=lambda A,h:np.interp(h,t,A)
        y=x.reindex(n);yd=x.reindex(day)
        if y.f.notna().sum()<9 or y.c.notna().sum()<9 or yd.f.notna().sum()<5:continue
        R.append((q.id,d.month,g(F,day).max(),g(F,n).min(),g(K,n).mean(),yd.f.max(),y.f.min(),y.c.mean()*100))
r=pd.DataFrame(R,columns='id m fhi flo fc ohi olo oc'.split());print(len(r),r.id.nunique(),r.describe().round(1).loc[['mean','50%']].to_string())
print('low error',round((r.flo-r.olo).mean(),1),round((r.flo-r.olo).abs().mean(),1))
for lo in(30,28,25):
  for c in(20,30,40):
    s=r[(r.fhi>=36)&(r.flo<=lo)&(r.fc<=c)];base=r[r.fhi>=36]
    print(lo,c,'n',len(s),'measured: <32F',round((s.olo<32).mean(),2),'<=28F',round((s.olo<=28).mean(),2),'sky<35%',round((s.oc<35).mean(),2),'both(<32&clear)',round(((s.olo<32)&(s.oc<35)).mean(),2),'thawed that day',round((s.ohi>32).mean(),2),'| all thaw nights both',round(((base.olo<32)&(base.oc<35)).mean(),2))
