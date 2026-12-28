import numpy as np,pandas as pd,os,build; build.H=96
from build import parts,hourly,MODELS,N
p=build.p; o=pd.read_csv('obs.csv'); o=o[o.q.isna()]; S=dict(zip(zip(o.station_id,o.date),o.snow)); P=dict(zip(zip(o.station_id,o.date),o.prcp)); FN={'icon':['dwd_icon_global_native','dwd_icon'],'gem':['cmc_gem_gdps_15km']}
R=[]
for d in pd.date_range('2026-11-21','2026-12-18'):
    A=[]
    for m in MODELS:
        for q in FN.get(m,[m]):
            f=f'fc/{q}_{d:%Y%m%d}.npz'
            if os.path.exists(f):
                z=np.load(f); E=np.load(f'fc/cell_{q}.npz')['E']; x,t=hourly(z['ph'],z['p'],z['th'],z['t'],96); r=parts(x,t,E); ix=(12-p.tz.values)[:,None]+np.arange(24)[None]; g=[np.take_along_axis(v,ix,1) for v in r]; tt=np.take_along_axis(t+((np.where(np.isfinite(E),E,p.elev)-p.elev.values)*.0065)[:,None],ix,1); A.append([v.sum(1) for v in g]+[(tt*g[0]).sum(1)/np.maximum(g[0].sum(1),1e-6)]); break
        else: A.append([np.full(N,np.nan)]*4)
    A=np.array(A,float)
    for i in range(N):
        k=(p.id[i],f'{d+pd.Timedelta(days=int(p.off[i])):%Y-%m-%d}')
        if k in S: R.append((d,p.state[i],p.west[i],p.elev[i],S[k],P[k],np.nanmean(A[:,0,i])/25.4,np.nanmean(A[:,1,i])/25.4,np.nanmean(A[:,2,i]),np.nanmean(A[:,3,i]))+tuple(A[:,2,i]))
R=pd.DataFrame(R,columns=['d','st','west','elev','snow','prcp','w','sw','ours','t']+MODELS); R.to_pickle('R.pkl')
G={**{s:'Northeast' for s in 'ME NH VT NY MA CT RI'.split()},**{s:'MidAtl' for s in 'PA WV MD VA NC NJ TN'.split()},**{s:'Midwest' for s in 'MI WI MN IL IN OH IA MO'.split()}}; R['g']=np.where(R.west,'West',R.st.map(G).fillna('other'))
a=R.groupby('g')[['snow','prcp','w','sw','ours']].sum(); a['snow x']=a.ours/a.snow; a['water x']=R.dropna(subset=['prcp']).groupby('g').apply(lambda q:q.w.sum()/q.prcp.sum()); a['n']=R.groupby('g').size(); print(a.round(2))
E=R[~R.west]; print(E.groupby('d')[['snow','ours']].sum().round(0).T.to_string()); b=pd.cut(E.t,[-40,-6,-3,-1,0,1,2,4,30]); q=E.groupby(b,observed=True)[['snow','ours','sw','w']].sum(); q['x']=q.ours/q.snow; print(q.round(2)); W=R[R.west]; q=W.groupby(pd.cut(W.t,[-40,-6,-3,-1,0,1,2,4,30]),observed=True)[['snow','ours']].sum(); q['x']=q.ours/q.snow; print(q.round(2)); print((E[MODELS].sum()/E.snow.sum()).round(2).to_dict())
