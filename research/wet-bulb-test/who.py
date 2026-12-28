from score import *
o=pd.read_parquet('fc/air.parquet'); p=pd.read_csv('points.csv').set_index('id'); MO=[11,12,1,2,3,4]
nm=pd.read_csv('doc/west.csv').set_index('GHCN_ID')
for y in(2025,2026):
    z=np.load(f'air_{y}.npz'); d,T,R,P=load('air') if y==2025 else (d,T,R,P)
    k=((winter(d.hour)==y)&d.hour.dt.month.isin(MO)&d['T'].between(-3,6)).values&np.isfinite(T[:,0]); x=d[k].reset_index(drop=True); s=(x.kind=='S').values
    x['a']=(z['AIR']>=.5)==s; x['w']=(z['WET']>=.5)==s; x['n']=(z['WET-NBM']>=.5)==s; x['s']=s; x['mT']=wavg(T[k],W1); x['net']=x.w.astype(int)-x.a
    g=x.groupby('STATION').agg(n=('a','size'),snow=('s','mean'),a=('a','mean'),w=('w','mean'),net=('net','sum'),obsT=('T','mean'),mT=('mT','mean'),elev=('elev','first'),rainBelow0=('T',lambda q:0)).join(nm[['NAME','STATE','ICAO']])
    g['rainBelow0']=x[(~s)&(x['T']<-.5)].groupby('STATION').size().reindex(g.index).fillna(0)/x[x['T']<-.5].groupby('STATION').size().reindex(g.index)
    print(y,'net hours gained',x.net.sum()); print(g.sort_values('net').head(9).round(2).to_string()); print(g.sort_values('n').tail(5).round(2).to_string())
    x['Tb']=pd.cut(x['T'],[-3.1,-1,0,1,2,3,4,6]); print(x.groupby('Tb',observed=True).agg(n=('s','size'),snow=('s','mean'),a=('a','mean'),w=('w','mean')).round(3).T.to_string())
    print('loo: worst case dropping one station, months won',[int(sum(x[(x.hour.dt.month==m)&(x.STATION!=q)][['w','a']].mean().diff().iloc[1]<0 for m in MO)) for q in g.sort_values('net').index[:6]])
