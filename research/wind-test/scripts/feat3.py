# one row per resort-day: every wind measure, 6 AM to 6 PM, stitched winters; and run-based for fall 2026 at leads 1-5
import numpy as np,pandas as pd,sys
P=pd.read_csv('lpts2.csv'); MG='ecmwf_ifs025 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon ukmo_global_deterministic_10km meteofrance_arpege_world025 cma_grapes_global cmc_gem_gdps'.split()
SHORT=dict(zip(MG,'ec gfs nbm hrrr icon ukmo arp cma gem'.split()))
REN={'dwd_icon':'dwd_icon_global_native','cmc_gem_gdps':'cmc_gem_gdps_15km'}; SH={'ecmwf_ifs025','dwd_icon_global_native','meteofrance_arpege_world025','cma_grapes_global'}
def hourly(t,v,w):
    o=np.full((v.shape[0],len(w)),np.nan); g=(w>=t[0])&(w<=t[-1]); j=np.searchsorted(t,w[g]); j0=np.maximum(j-1,0); f=np.where(t[j]==w[g],1.,(w[g]-t[j0])/np.maximum(t[j]-t[j0],1)); o[:,g]=v[:,j0]*(1-f)+v[:,j]*f; return o
def load(var,m,tag):
    z=np.load(f'l3_{var}/{m}_{tag}.npz'); k=1/2.23694 if 'direction' in var else 1.
    if tag=='st': return z['t'],z['v']*k
    o=np.r_[0,np.cumsum(z['n'])]; V=z['v']; T=z['t']; R={}
    for i,q in enumerate(z['keys']):
        t=T[o[i]:o[i+1]]
        if len(t)<10: continue
        if var=='wind_gusts_10m' and m in SH: t=t+(t[1]-t[0])
        R[str(q)]=(t,V[:,o[i]:o[i+1]]*k)
    return R
GU='wind_gusts_10m'; UV='wind_{}_component_10m'; U7='wind_{}_component_700hPa'
def sets(tag):
    D={(GU,m):load(GU,REN.get(m,m) if tag=='run' else m,tag) for m in MG}
    for m in('ecmwf_ifs025','ncep_gfs025'):
        for c in 'uv': D[U7.format(c),m]=load(U7.format(c),m,tag)
    for m in('ecmwf_ifs025','ncep_gfs013','ncep_hrrr_conus','meteofrance_arpege_world025'):
        for c in 'uv': D[UV.format(c),m]=load(UV.format(c),m,tag)
    for m in('ncep_nbm_conus','ukmo_global_deterministic_10km'):
        for c in('speed','direction'): D[f'wind_{c}_10m',m]=load(f'wind_{c}_10m',m,tag)
    return D
def nws(day,iss,a,k,base='nd3_'):
    import os; o={}; q=np.arange(len(k)); N={e:np.load(f'{base}{e}/{iss}.npz') if os.path.exists(f'{base}{e}/{iss}.npz') else None for e in('wgust','wspd','wdir')}
    for e in('wgust','wspd'):
        z=N[e]
        if z is None or not len(z['t']): continue
        t=z['t'].astype('int64'); s=(t>=a)&(t<a+43200)
        if s.sum()>=10: o['n'+e]=np.nanmax(z['v'][s][:,k],0)
        if e=='wgust' and s.sum()>=10 and N['wdir'] is not None and len(N['wdir']['t']):
            x=z['v'][s][:,k]; x=np.where(np.isfinite(x),x,-1); jj=t[s][x.argmax(0)]; td=N['wdir']['t'].astype('int64'); d=np.radians([N['wdir']['v'][np.abs(td-jj[i]).argmin(),k[i]] for i in q]); o['nu'],o['nv']=-np.sin(d),-np.cos(d)
    return o
def rows(D,days,lead):
    out=[]
    for day in days:
        iss=str((pd.Timestamp(day)-pd.Timedelta(days=lead or 1)).date())
        for tz,g in P.groupby('tz'):
            k=g.index.values; a=int(pd.Timestamp(day+' 06:00',tz=tz).timestamp()); w=a+3600*np.arange(1,13); H={}
            for key,S in D.items():
                x=S if not lead else S.get(iss)
                if x is not None: 
                    h=hourly(x[0],x[1][k],w)
                    if (np.isfinite(h).sum(1)>=10).any(): H[key]=h
            mx=lambda h:np.where(np.isfinite(h).sum(1)>=10,np.nanmax(np.where(np.isfinite(h),h,-1),1),np.nan)
            o={'g_'+SHORT[m]:mx(H[GU,m]) for m in MG if (GU,m) in H}
            if len(o)<3: continue
            G=np.array(list(o.values())); o['nm']=np.isfinite(G).sum(0); o['avg']=np.nanmean(G,0); o['lo'],o['hi'],o['sd']=np.nanmin(G,0),np.nanmax(G,0),np.nanstd(G,0)
            M=np.nanmean([H[GU,m] for m in MG if (GU,m) in H],0); o['hrs30']=(M>=30).sum(1); o['mean']=np.nanmean(M,1)
            for c,m,nm in[(U7,'ecmwf_ifs025','7ec'),(U7,'ncep_gfs025','7gf'),(UV,'ecmwf_ifs025','sec'),(UV,'ncep_gfs013','sgf'),(UV,'ncep_hrrr_conus','shr'),(UV,'meteofrance_arpege_world025','sar')]:
                if (c.format('u'),m) in H and (c.format('v'),m) in H: o['w'+nm]=mx(np.hypot(H[c.format('u'),m],H[c.format('v'),m]))
            for m,nm in(('ncep_nbm_conus','snb'),('ukmo_global_deterministic_10km','suk')):
                if ('wind_speed_10m',m) in H: o['w'+nm]=mx(H['wind_speed_10m',m])
            s=[o[x] for x in o if x.startswith('ws')]; 
            if s: o['spd']=np.nanmean(s,0)
            if all((U7.format(c),m) in H for c in 'uv' for m in('ecmwf_ifs025','ncep_gfs025')):
                u,v=[np.mean([H[U7.format(c),m] for m in('ecmwf_ifs025','ncep_gfs025')],0) for c in 'uv']; sp=np.hypot(u,v); 
                if np.isfinite(sp).all(): j=sp.argmax(1); q=np.arange(len(k)); o['w700']=sp[q,j]; o['u']=u[q,j]/np.maximum(sp[q,j],1); o['v']=v[q,j]/np.maximum(sp[q,j],1)
            if lead<=1: o.update(nws(day,iss,a,k))
            f=pd.DataFrame(o); f['resort']=P.resort.values[k]; f['day']=day; f['lead']=lead; out.append(f)
    return pd.concat(out,ignore_index=True)
if __name__=='__main__':
    D=sets('st'); days=[str(d.date()) for a,b in(('2023-11-15','2024-05-12'),('2024-11-15','2025-05-12'),('2025-11-15','2026-05-12')) for d in pd.date_range(a,b)]
    f=rows(D,days,0); f.to_parquet('feat3_st.parquet'); print(len(f)); 
    f['w']=f.day.str[:4]; print(f.groupby('w')[['nm','avg','g_ec','g_gfs','g_nbm','g_hrrr','g_icon','g_ukmo','g_arp','g_cma','g_gem','spd','w700']].mean().round(1).to_string()); print(f.groupby('w').apply(lambda q:q[['g_ec','g_gfs','g_nbm','g_hrrr','g_icon','g_ukmo','g_arp','g_cma','g_gem','w700','spd']].corrwith(q.avg)).round(2).to_string())
    D=sets('run'); f=pd.concat([rows(D,[str(d.date()) for d in pd.date_range('2026-09-27' if l<3 else '2026-09-30','2026-12-27')],l) for l in(1,2,3,4,5)]); f.to_parquet('feat3_run.parquet'); print(len(f),f.groupby('lead').avg.mean().round(1).to_dict())
