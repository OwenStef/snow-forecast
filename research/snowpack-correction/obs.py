import numpy as np,pandas as pd
from zoneinfo import ZoneInfo
P=pd.read_pickle('P.pkl'); S=P[P.kind=='snow'].reset_index(drop=True); ix={i:k for k,i in enumerate(S.id)}
# rows: k, t0,t1 (unix), prcp mm, dswe mm, snow in
out=[]
a=pd.read_pickle('awdb.pkl'); a['date']=pd.to_datetime(a.date.str[:10])
for (i,el),g in a[a.el.isin(['PREC','WTEQ'])].groupby(['id','el']):
    k=ix[i]; tz=S.tz[k]; tz=-8 if tz is None or not np.isfinite(tz) else tz
    s=g.set_index('date').v.astype(float).asfreq('D'); d=(s-s.shift(1))*25.4  # AWDB daily value is the reading at the END of that day (verified by lag test)
    d=d.where(d>-10).clip(lower=0); d=d.where(d<250)
    for dt,v in d.dropna().items():
        t=int(dt.timestamp()-tz*3600); out.append((k,t,t+86400,el,v))
g=pd.read_csv('dl/ghcn.csv',header=None,names='id date el v m q s t'.split(),dtype=str); g=g[g.q.isna()&g.id.isin(ix)&g.el.isin(['PRCP','SNOW'])]
def fix(x):
    try: h=int(float(x)); return h if 0<=h<=2400 else None
    except: return None
cache={}
for i,dt,el,v,t in zip(g.id,g.date,g.el,g.v,g.t):
    k=ix[i]; h=fix(t)
    ck=(k,dt,h)
    if ck not in cache:
        z=ZoneInfo(S.rtz[k]); base=pd.Timestamp(dt)
        if i.startswith('USW') or h in(2400,0): e=(base+pd.Timedelta(days=1)).tz_localize('Etc/GMT+%d'%round(-S.lon[k]/15)).timestamp()
        elif h is not None: e=(base+pd.Timedelta(minutes=h//100*60+h%100)).tz_localize(z,ambiguous=True,nonexistent='shift_forward').timestamp()
        elif i.startswith('CA'): e=(base+pd.Timedelta(hours=30)).timestamp()
        else: e=None
        cache[ck]=e
    e=cache[ck]
    if e: e=round(e/3600)*3600; out.append((k,e-86400,e,el,float(v)/10 if el=='PRCP' else float(v)/25.4))
o=pd.DataFrame(out,columns='k t0 t1 el v'.split()); o['el']=o.el.replace({'PREC':'PRCP'})
o=o.pivot_table(index=['k','t0','t1'],columns='el',values='v',aggfunc='first').reset_index()
o.to_pickle('obs.pkl'); S.to_pickle('S.pkl'); print(o.describe().to_string()); print(o.groupby(o.k.map(S.region))[['PRCP','WTEQ','SNOW']].count())
# neighbour check: a big total that the 5 nearest gauges flatly contradict is dropped
from scipy.spatial import cKDTree
u=np.c_[S.lat*69,S.lon*69*np.cos(np.radians(S.lat))]; _,nb=cKDTree(u).query(u,k=9); o['d']=o.t0//86400
tot=0
for c,lim in (('PRCP',40),('WTEQ',40),('SNOW',10)):
    q=o.pivot_table(index='k',columns='d',values=c).reindex(range(len(S))); 
    for i in o.index[o[c]>lim]:
        k,d=int(o.k[i]),int(o.d[i]); n=q.loc[nb[k][1:]][[x for x in(d-1,d,d+1) if x in q.columns]].max(axis=1).dropna()
        if len(n)>=3 and n.median()<o.at[i,c]/6: o.at[i,c]=np.nan; tot+=1
print('dropped',tot); o.drop(columns='d').to_pickle('obs.pkl')
