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
print('--- LINE'); Tm=wavg(T,np.ones(11)); L={'line now (air 1.0)':Tm<1,'air 1.5':Tm<1.5,'wet bulb 1.0':wavg(W,np.ones(11))<1,'wet 1.0, NBM humidity':wavg(Wn,np.ones(11))<1}
for nme,m0 in(('all stations',b),('faulty out',b&~o.STATION.isin(bad).values)):
    for y in(2025,2026):
        m=m0&(wt==y); c={k:(v==s)[m] for k,v in L.items()}; c0=c['line now (air 1.0)']
        for k,v in c.items(): print(nme,y,k,round(100*v.mean(),2),'months won',sum(v[mo[m]==x].mean()>c0[mo[m]==x].mean() for x in MO),'of 6; gain 95%',(100*pct_boot(o.hour.dt.date[m],v,c0)).round(2))
