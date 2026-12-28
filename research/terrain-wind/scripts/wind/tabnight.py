import numpy as np,pandas as pd,glob,os,sys
P=pd.read_csv('big/points.csv'); T=pd.read_csv('big/terr.csv').set_index('id').loc[P.id].reset_index(); ix={i:k for k,i in enumerate(P.id)}; st=P.net.str[:2]
P['tz']=np.where(st=='AZ','America/Phoenix',np.where(st.isin(['CA','NV','OR','WA'])|((st=='ID')&(P.lat>45.5)),'America/Los_Angeles','America/Denver')); tz=P.set_index('id').tz
def daily(folder):
    o=pd.concat([pd.read_parquet(f) for f in glob.glob(folder+'/*.parquet')]); o=o[o.id.isin(ix)&(o.g>=0)&(o.g<=120)]
    if str(o.t.dtype).endswith('UTC]'): o['t']=o.t.dt.tz_localize(None)
    o['h']=np.where(o.inst==1,o.t.dt.floor('h'),(o.t-pd.Timedelta('1min')).dt.floor('h')); o['h']=pd.to_datetime(o.h)
    h=o.groupby(['id','h']).g.max().reset_index().sort_values(['id','h']); s=h.groupby('id'); one=pd.Timedelta('1h')
    a=s.g.shift(1).where(h.h-s.h.shift(1)==one); b=s.g.shift(-1).where(s.h.shift(-1)-h.h==one); h=h[~((h.g>45)&(h.g>2.2*a.fillna(0))&(h.g>2.2*b.fillna(0))&(a.notna()|b.notna()))]
    h['tz']=h.id.map(tz); q=[]
    for z,x in h.groupby('tz'): l=(x.h-pd.Timedelta('12h')).dt.tz_localize('UTC').dt.tz_convert(z); q.append(pd.DataFrame(dict(id=x.id,g=x.g,day=l.dt.strftime('%Y-%m-%d'),hr=l.dt.hour)))
    q=pd.concat(q); q=q[(q.hr>=6)&(q.hr<18)]; r=q.groupby(['id','day']).g.agg(obs='max',n='size',zero=lambda v:(v==0).sum(),steady_obs='mean').reset_index(); r=r[(r.n>=10)&(r.obs>=3)&(r.zero<3)]
    c=r.groupby('id').id.transform('size'); return r[c>=25]
SHIFT={'ecmwf_ifs025','dwd_icon_global_native','meteofrance_arpege_world025','dwd_icon','cma_grapes_global'}
def hourly(t,v,want):
    o=np.full((v.shape[0],len(want)),np.nan,'f4'); g=(want>=t[0])&(want<=t[-1]); j=np.searchsorted(t,want[g]); j0=np.maximum(j-1,0); w=np.where(t[j]==want[g],1.,(want[g]-t[j0])/np.maximum(t[j]-t[j0],1)); o[:,g]=v[:,j0]*(1-w)+v[:,j]*w; return o
def runs(m,d='fc'):
    z=np.load(f'big/{d}/{m}_run.npz'); o=np.r_[0,np.cumsum(z['n'])]; R={}; TT,VV=z['t'],z['v']
    for i,k in enumerate(z['keys']):
        t=TT[o[i]:o[i+1]].copy()
        if len(t)<10: continue
        if m in SHIFT: t=t+(t[1]-t[0])
        R[str(k)]=(t,VV[:,o[i]:o[i+1]])
    return R
def st(m,d='fc'): z=np.load(f'xw/{d}/{m}_st.npz'); return z['t'],z['v']
G='ecmwf_ifs025 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon ukmo_global_deterministic_10km meteofrance_arpege_world025 cma_grapes_global'.split()
LEAD=int(sys.argv[2]) if len(sys.argv)>2 else 1
def table(tag):
    ob=daily({'winter':'obsw','x':'obsx'}.get(tag,'obsf')); print(tag,len(ob),'station-days',ob.id.nunique(),'stations',flush=True)
    M=G+(['cmc_gem_gdps'] if tag in('winter','x') else ['cmc_gem_gdps_15km','ncep_rrfs_conus']); F={}
    for m in M:
        if tag in('winter','x'): F[m]=st(m)
        elif m=='dwd_icon': r=runs('dwd_icon'); r.update(runs('dwd_icon_global_native')); F[m]=r
        else: F[m]=runs(m)
    U,V=(st('ncep_gfs025','w_u'),st('ncep_gfs025','w_v')) if tag in('winter','x') else (runs('ncep_gfs025','w_u'),runs('ncep_gfs025','w_v')); out=[]
    ob['tz']=ob.id.map(tz)
    if LEAD>1: ob=ob[ob.day>='2026-11-21']
    for (day,z),g in ob.groupby(['day','tz']):
        a=int(pd.Timestamp(day+' 06:00',tz=z).timestamp()); w=a+43200+3600*np.arange(1,13); k=g.id.map(ix).values; iss=str((pd.Timestamp(day)-pd.Timedelta(days=LEAD)).date()); C={}
        for m,x in F.items():
            if tag not in('winter','x'):
                x=x.get(iss)
                if x is None: continue
            h=hourly(x[0],x[1][k],w); f=np.isfinite(h); ok=f.sum(1)>=10; C[m]=np.where(ok,np.where(f,h,-1).max(1),np.nan)
        x,y=(U,V) if tag in('winter','x') else (U.get(iss),V.get(iss)); d=dict(id=g.id.values,day=day,obs=g.obs.values,steady_obs=g.steady_obs.values,**C)
        if x is None: continue
        u,v=hourly(x[0],x[1][k],w),hourly(y[0],y[1][k],w); d['w7']=np.nanmax(np.hypot(u,v),1); d['dir']=np.degrees(np.arctan2(-np.nanmean(u,1),-np.nanmean(v,1)))%360; out.append(pd.DataFrame(d))
    r=pd.concat(out,ignore_index=True); c=[m for m in M if m in r and m!='ncep_rrfs_conus']; r['avg']=r[c].mean(axis=1); r=r[r[c].notna().sum(axis=1)>=6]; r.to_parquet(f'big/night_{tag}{LEAD if LEAD>1 else ''}.parquet')
    print(len(r),r.id.nunique(),r[['obs','avg','w7']+[m for m in M if m in r]].agg(['mean','count']).round(1).T.to_string())
table(sys.argv[1])
