# Instrument check that never looks at rain vs snow rules: does the station report precipitation when nothing else says it is wet?
from score import *
p=pd.read_csv('points.csv').set_index('id'); MO=[11,12,1,2,3,4]; nm=pd.read_csv('doc/west.csv').set_index('GHCN_ID')
o,T,R,P=load('air'); wt=winter(o.hour).values; mo=o.hour.dt.month.values; b=np.isfinite(T[:,0])&np.isin(mo,MO)&o['T'].between(-3,6).values&(wt>=2025)
rh=100*np.exp(17.67*o.Td/(o.Td+243.5)-17.67*o['T']/(o['T']+243.5)).values; mp=wavg(P,W1); s=(o.kind=='S').values
o['dry']=(mp<.02)&~(o.P.fillna(0).values>0); o['rh']=rh; o['coldrain']=np.where(o['T']<-1.5,~s,np.nan)
for y in(2025,2026):
    g=o[b&(wt==y)].groupby('STATION').agg(n=('dry','size'),dry=('dry','mean'),rh=('rh','mean'),cr=('coldrain','mean'),ncold=('coldrain','count')); g=g[g.n>=20]
    print(y,'dry quantiles',g.dry.quantile([.5,.75,.9,.95,.99,1]).round(2).to_dict()); q=g[(g.dry>.4)|((g.cr>.5)&(g.ncold>=5))|(g.rh<70)]; print(q.join(nm[['NAME','STATE']]).round(2).to_string())
g=o[b&(wt<2027)].groupby('STATION').agg(n=('dry','size'),dry=('dry','mean'),rh=('rh','mean'),cr=('coldrain','mean'),nc=('coldrain','count')); lim=g.dry.quantile(.75)+3*(g.dry.quantile(.75)-g.dry.quantile(.25)); bad=set(g.index[(g.dry>lim)|((g.cr>.5)&(g.nc>=5))]); print('outlier limit',lim,'dropped',len(bad),nm.NAME.loc[list(bad)].to_dict(),'hours',o[b&o.STATION.isin(bad)].shape[0])
el=p.elev.loc[o.STATION].values.astype(float); W=wb(T,R,el); Wn=T-(T-W)[...,:1]; A={'AIR':wavg(share(T,1.5,2),W1),'WET':wavg(share(W,1,2),W1),'NBM':wavg(share(Wn,1,2),W1),'LINE':share(wavg(T,np.ones(11)),1.,2),'WLINE':share(wavg(W,np.ones(11)),1.,2)}
for name,m0 in(('protocol',b),('faulty stations out',b&~o.STATION.isin(bad).values),('only Beaver out',b&(o.STATION!='USI0000KU52').values),('hours with dry models out',b&~o.dry.values)):
    for y in(2025,2026,2027):
        m=m0&(wt==y); ok={k:((a>=.5)==s)[m] for k,a in A.items()}; day=o.hour.dt.date[m]; ms=[x for x in MO if (mo[m]==x).any()]
        won=lambda a:sum(ok[a][mo[m]==x].mean()>ok['AIR'][mo[m]==x].mean() for x in ms)
        print(f'{name:28}{y} n={m.sum()} '+' '.join(f'{k}={100*v.mean():.2f}' for k,v in ok.items()),'WET-AIR',(100*pct_boot(day,ok['WET'],ok['AIR'])).round(2),f"months WET {won('WET')}/{len(ms)} NBM {won('NBM')}/{len(ms)}",'drift',{k:round(100*(A[k][m].mean()-s[m].mean()),1) for k in('AIR','WET','NBM')})
print('--- SNOTEL by month, both winters together')
d=pd.concat([pd.read_parquet(f'sno_{y}.parquet') for y in(2025,2026)]); x=d.assign(m=d.date.dt.month)
print(pd.DataFrame({k:x.groupby('m').apply(lambda q:np.average(abs(q[k]-q.f),weights=q.pr)) for k in('AIR','WET','WET-NBM')}).loc[MO].round(4).T.to_string())
print({k:round(np.average(d[k]-d.f,weights=d.pr),4) for k in('AIR','WET','WET-NBM')})
for m in(3,4):
    q=d[(d.date.dt.month==m)&(d.date>='2026-01-01')]; print(m,'2026 CI',pct_boot(q.date.dt.date,abs(q.WET-q.f)*q.pr/q.pr.mean(),abs(q.AIR-q.f)*q.pr/q.pr.mean()).round(4), 'by TMAX>45F share',(q.TMAX>45).mean().round(2),{t:[round(np.average(abs(z[k]-z.f),weights=z.pr),4) for k in('AIR','WET')] for t,z in(('cool',q[q.TMAX<=45]),('warm',q[q.TMAX>45]))})
