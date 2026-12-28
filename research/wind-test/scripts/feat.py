import numpy as np,pandas as pd,os
P=pd.read_csv('lpts.csv'); MG='ecmwf_ifs025 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon ukmo_global_deterministic_10km meteofrance_arpege_world025 cma_grapes_global cmc_gem_gdps'.split()
REN={'dwd_icon':'dwd_icon_global_native','cmc_gem_gdps':'cmc_gem_gdps_15km'}; SH={'ecmwf_ifs025','dwd_icon_global_native','meteofrance_arpege_world025','cma_grapes_global'}
def hourly(t,v,w):
    o=np.full((v.shape[0],len(w)),np.nan); g=(w>=t[0])&(w<=t[-1]); j=np.searchsorted(t,w[g]); j0=np.maximum(j-1,0); f=np.where(t[j]==w[g],1.,(w[g]-t[j0])/np.maximum(t[j]-t[j0],1)); o[:,g]=v[:,j0]*(1-f)+v[:,j]*f; return o
def load(var,m,tag):
    z=np.load(f'lf_{var}/{m}_{tag}.npz'); o=np.r_[0,np.cumsum(z['n'])]
    if tag=='st': return z['t'],z['v']
    R={}
    for i,k in enumerate(z['keys']):
        t=z['t'][o[i]:o[i+1]]; 
        if len(t)<10: continue
        if var=='wind_gusts_10m' and m in SH: t=t+(t[1]-t[0])
        R[str(k)]=(t,z['v'][:,o[i]:o[i+1]])
    return R
W3=['wind_gusts_10m','wind_u_component_700hPa','wind_v_component_700hPa']
S={(v,m):load(v,m,'st') for v in W3 for m in(MG if v==W3[0] else MG[:2])}; R={(v,m):load(v,REN.get(m,m),'run') for v in W3 for m in(MG if v==W3[0] else MG[:2])}
rows=[]
for day in [str(d.date()) for d in list(pd.date_range('2025-11-22','2026-05-11'))+list(pd.date_range('2026-12-08','2026-12-27'))]:
    iss=str((pd.Timestamp(day)-pd.Timedelta('1D')).date()); live=day>'2026-11'
    N={}
    for e in('wgust','wdir'):
        f=f'nd_{e}/{iss}.npz'; N[e]=np.load(f) if os.path.exists(f) else None
    for tz,g in P.groupby('tz'):
        k=g.index.values; a=int(pd.Timestamp(day+' 06:00',tz=tz).timestamp()); w=a+3600*np.arange(1,13); H={}
        for key in S:
            x=R[key].get(iss) if live else S[key]
            if x is not None: H[key]=hourly(x[0],x[1][k],w)
        G=[np.where(np.isfinite(h).sum(1)>=10,np.nanmax(np.where(np.isfinite(h),h,-1),1),np.nan) for (v,m),h in H.items() if v==W3[0]]; avg=np.nanmean(G,0)
        u,v=[np.mean([h for (q,m),h in H.items() if q==c],0) for c in W3[1:]]; sp=np.hypot(u,v); j=np.nanargmax(np.where(np.isfinite(sp),sp,-1),1); q=np.arange(len(k))
        nws=nd=np.full(len(k),np.nan)
        if N['wgust'] is not None:
            t=N['wgust']['t'].astype('int64'); s=(t>=a)&(t<a+43200)
            if s.sum()>=10:
                x=N['wgust']['v'][s][:,k]; nws=np.nanmax(x,0); jj=t[s][np.nanargmax(x,0)]
                if N['wdir'] is not None:
                    td=N['wdir']['t'].astype('int64'); nd=np.array([N['wdir']['v'][np.abs(td-jj[i]).argmin(),k[i]] for i in q])
        for i in q: rows.append(dict(resort=P.resort[k[i]],day=day,avg=avg[i],nws=nws[i],nwsdir=nd[i],w700=sp[i,j[i]],m700=sp[i].mean(),u=u[i,j[i]],v=v[i,j[i]],nm=len(G)))
f=pd.DataFrame(rows); f['dir']=(np.degrees(np.arctan2(-f.u,-f.v))%360); f.to_csv('feat.csv',index=False); print(f.describe().round(1).to_string())
