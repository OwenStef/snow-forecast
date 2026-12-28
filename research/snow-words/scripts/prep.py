import pandas as pd,numpy as np
st=pd.read_fwf('ghcn/st.txt',colspecs=[(0,11),(12,20),(21,30),(31,37),(38,40)],names=['id','lat','lon','elev','state'])
W='WA OR CA ID NV UT AZ MT WY CO NM'.split();E_='VT NH ME NY MA MI WI MN PA WV'.split()
st=st[(st.state.isin(W)&(st.elev>1000))|(st.state.isin(E_)&(st.elev>250))]
L=[]
for y in(2024,2025,2026):
    d=pd.read_csv(f'ghcn/{y}.csv',names=['id','date','el','v','t'],dtype={'t':'str'});d=d[d.id.isin(st.id)]
    m=(d.date//100)%100;d=d[m.isin([11,12,1,2,3,4])]
    a=d[d.el=='SNOW'].set_index(['id','date']).v.rename('snow');b=d[d.el=='PRCP'].set_index(['id','date'])
    L.append(pd.concat([a,b.v.rename('prcp'),b.t.rename('time')],axis=1,join='inner').reset_index())
o=pd.concat(L);o=o[(o.date>=20241101)]
o['w']=np.where((o.date//100)%100>6,o.date//10000+1,o.date//10000)
o=o[(o.snow>=76)&(o.prcp>=25)];o['ratio']=o.snow/(o.prcp/10);o=o.merge(st,on='id')
o=o[o.id.str.startswith('US1')|o.time.notna()|o.id.str.startswith('USC')]
o['time']=o.time.fillna('0700');o=o[o.time.between('0500','0900')]
print(len(o),o.id.nunique());print(o.groupby(['w',o.state.isin(W)]).size());print(o.ratio.describe(percentiles=[.02,.1,.25,.5,.75,.9,.98]))
# round-number habit: exactly 10:1 suggests the water was guessed from the snow
r10=(abs(o.ratio-10)<.05);print('exact 10:1',r10.mean());bad=o.assign(r=r10).groupby('id').r.agg(['mean','size']);bad=bad[(bad['mean']>.4)&(bad['size']>=3)].index;print('guessers',len(bad));o=o[~o.id.isin(bad)]
n=o.groupby('id').size();keep=n[n>=2].index;o=o[o.id.isin(keep)];o.to_parquet('obs.parquet')
p=o.groupby('id')[['lat','lon','elev','state']].first().reset_index();p.to_csv('points.csv',index=False);print(len(p),len(o));print(p.state.value_counts().to_dict())
