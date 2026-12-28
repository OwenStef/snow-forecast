import numpy as np,pandas as pd,glob,os
P=pd.read_csv('lp6.csv'); share=lambda t:np.clip((2.5-t)/2,0,1); ratio=lambda t:np.clip(10-.55*t,8,18)
def one(tz,tt,tv,pt,pv,adj):
    t=pd.Series(tv+adj,pd.to_datetime(tt,unit='s',utc=True)); t=t[~t.index.duplicated()].dropna().sort_index().resample('1h').interpolate(limit=6)
    p=pd.Series(pv,pd.to_datetime(pt,unit='s',utc=True)); p=p[~p.index.duplicated()].dropna().clip(lower=0).sort_index(); st=pd.Series(p.index,p.index).diff().dt.total_seconds().div(3600).fillna(1).clip(1,6)
    out=[]   # spread each step's total over its hours
    for h in range(int(st.max())):
        k=st>h; out.append(pd.Series((p/st)[k].values,p.index[k]-pd.Timedelta(hours=h)))
    p=pd.concat(out).groupby(level=0).sum(); c=t.reindex(p.index); s=(p/25.4*share(c)*ratio(c)).dropna(); s.index=(s.index-pd.Timedelta(hours=1)).tz_convert(tz); t.index=t.index-pd.Timedelta(hours=1); t=t.tz_convert(tz); return s,t
def day(s,t):   # snow 6 AM to 6 AM ending that morning; low 6 AM to 6 PM
    d=(s.index-pd.Timedelta(hours=6)); g=s.groupby(d.strftime('%Y-%m-%d')).agg(['sum','size']); g=g[g['size']>=20]['sum']; g.index=(pd.to_datetime(g.index)+pd.Timedelta(days=1)).strftime('%Y-%m-%d'); b=t[(t.index.hour>=6)&(t.index.hour<18)]; n=b.groupby(b.index.strftime('%Y-%m-%d')).agg(['min','size']); return g,n[n['size']>=11]['min']*1.8+32
def st():
    S=[];L=[]
    for f in sorted(glob.glob('t6/precipitation/*_st.npz')):
        m=f.split('/')[-1][:-7]; a,b=np.load(f'{f}'),np.load(f'{f}'.replace('precipitation','temperature_2m')); k=1/2.23694
        for i,(r,tz,el) in enumerate(zip(P.resort,P.tz,P.elev)): s,t=day(*one(tz,b['t'],b['v'][i]*k,a['t'],a['v'][i]*k,(b['E'][i]-el*.3048)*.0065)); S.append(s.rename('snow').to_frame().assign(resort=r,m=m)); L.append(t.rename('lo').to_frame().assign(resort=r,m=m))
    q=lambda X,c:pd.concat(X).rename_axis('day').reset_index().groupby(['resort','day'])[c].agg(['mean','size']).query('size>=4')['mean'].rename(c); return pd.concat([q(S,'snow'),q(L,'lo')],axis=1).reset_index()
def runs():
    X=[]
    for f in sorted(glob.glob('t6/precipitation/*_run.npz')):
        m=f.split('/')[-1][:-8]; a,b=np.load(f),np.load(f.replace('precipitation','temperature_2m')); ca,cb=np.r_[0,np.cumsum(a['n'])],np.r_[0,np.cumsum(b['n'])]; kb={str(q):j for j,q in enumerate(b['keys'])}; k=1/2.23694
        for j,q in enumerate(a['keys']):
            q=str(q); w=kb.get(q)
            if w is None: continue
            for i,(r,tz,el) in enumerate(zip(P.resort,P.tz,P.elev)):
                s,t=day(*one(tz,b['t'][cb[w]:cb[w+1]],b['v'][i,cb[w]:cb[w+1]]*k,a['t'][ca[j]:ca[j+1]],a['v'][i,ca[j]:ca[j+1]]*k,(b['E'][i]-el*.3048)*.0065)); z=pd.concat([s.rename('snow'),t.rename('lo')],axis=1).rename_axis('day').reset_index(); z['lead']=(pd.to_datetime(z.day)-pd.Timestamp(q)).dt.days; X.append(z.assign(resort=r,m=m))
    return pd.concat(X).query('lead>=1 and lead<=5').groupby(['resort','day','lead'])[['snow','lo']].mean().reset_index()
if __name__=='__main__': a=st(); a.to_parquet('s6.parquet'); r=runs(); r.to_parquet('s6r.parquet'); print(a.groupby('resort')[['snow','lo']].describe().round(1).T.to_string()); j=r.merge(a,on=['resort','day'],suffixes=('','0')); print(j.groupby(['resort','lead']).apply(lambda q:pd.Series(dict(n=len(q),r=q.snow.corr(q.snow0),snow=q.snow.mean(),snow0=q.snow0.mean(),lo=(q.lo-q.lo0).mean()))).round(2).to_string())
