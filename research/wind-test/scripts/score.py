# python3 score.py : builds table_{fall,winter}.csv (one row per station-day-lead) and prints the tests of PROTOCOL.md
import numpy as np,pandas as pd,os,sys
P=pd.read_csv('points.csv'); ix={i:k for k,i in enumerate(P.id)}
M='ecmwf_ifs025 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon_global_native ukmo_global_deterministic_10km meteofrance_arpege_world025 cma_grapes_global cmc_gem_gdps_15km'.split()
SHIFT={'ecmwf_ifs025','dwd_icon_global_native','meteofrance_arpege_world025','dwd_icon','cma_grapes_global'}  # step 0 has no gust, so the first value belongs to the second time (checked in align.py)
def hourly(t,v,want):   # linear between steps, as Open-Meteo fills 3-hour steps; nothing past the last step
    t=np.asarray(t); o=np.full((v.shape[0],len(want)),np.nan); g=(want>=t[0])&(want<=t[-1]); j=np.searchsorted(t,want[g]); j0=np.maximum(j-1,0); w=np.where(t[j]==want[g],1.,(want[g]-t[j0])/np.maximum(t[j]-t[j0],1)); o[:,g]=v[:,j0]*(1-w)+v[:,j]*w; return o
def runs(m,tag='run'):
    f=f'fc/{m}_{tag}.npz'
    if not os.path.exists(f): return None
    z=np.load(f); o=np.r_[0,np.cumsum(z['n'])]; R={}
    for i,k in enumerate(z['keys']):
        t=z['t'][o[i]:o[i+1]].copy(); 
        if len(t)<10: continue
        if tag=='run' and m in SHIFT: t=t+(t[1]-t[0])
        R[str(k)]=(t,z['v'][:,o[i]:o[i+1]])
    return R
def window(day,tz): a=pd.Timestamp(day+' 06:00',tz=tz).tz_convert('UTC'); return int(a.timestamp())
def table(tag):
    ob=pd.read_csv(f'obs_{tag}.csv'); ob=ob[ob.id.isin(ix)]; F={}
    if tag=='fall':
        F={m:runs(m) for m in M}; old=runs('dwd_icon')
        for k,x in old.items(): F['dwd_icon_global_native'].setdefault(k,x)
        gem=None

    else:
        F={}
        for m in M:
            r=runs({'dwd_icon_global_native':'dwd_icon','cmc_gem_gdps_15km':'cmc_gem_gdps'}.get(m,m),'st')
            if r: F[m]=(np.concatenate([x[0] for x in r.values()]),np.concatenate([x[1] for x in r.values()],1))
    F={m:x for m,x in F.items() if x}; print(tag,'models',list(F)); rows=[]
    for lead in((1,2) if tag=='fall' else (1,)):
        for day,g in ob.groupby('day'):
            iss=str((pd.Timestamp(day)-pd.Timedelta(days=lead)).date()); f=f'nd/{iss}.npz'
            if not os.path.exists(f): continue
            z=np.load(f); nt=z['t'].astype('int64'); nv=z['v']
            for tz,gg in g.groupby(gg_tz(g)):
                a=window(day,tz); k=[ix[i] for i in gg.id]; s=(nt>=a)&(nt<a+12*3600); 
                if s.sum()<(10 if lead==1 else 4): continue
                nws=np.nanmax(nv[s][:,k],0); w=a+3600*np.arange(1,13); C={}
                for m,x in F.items():
                    if tag=='fall':
                        if iss not in x or (m=='ncep_hrrr_conus' and lead==2): continue
                        x=x[iss]
                    h=hourly(x[0],x[1][k],w); C[m]=np.where(np.isfinite(h).sum(1)>=10,np.nanmax(np.where(np.isfinite(h),h,-1),1),np.nan)
                for q,(i,r) in enumerate(gg.iterrows()): rows.append(dict(id=r.id,day=day,lead=lead,obs=r.obs,exposed=r.exposed,region=r.region,nws=nws[q],**{m:c[q] for m,c in C.items()}))
    t=pd.DataFrame(rows); mm=[m for m in M if m in t]; t['avg']=t[mm].round().mean(axis=1).round(); t['nmod']=t[mm].notna().sum(axis=1); 
    t['nws']=t.nws.round(); t=t.dropna(subset=['nws','avg']); t.to_csv(f'table_{tag}.csv',index=False); return t
def gg_tz(g): return g.id.map(dict(zip(P.id,P.tz)))
rng=np.random.default_rng(1)
def boot(t,n=2000):
    d=((t.nws-t.obs).abs()-(t.avg-t.obs).abs()); g=pd.DataFrame({'d':d,'day':t.day}).groupby('day').d.agg(['sum','size']).values; b=rng.integers(0,len(g),(n,len(g))); x=g[b,0].sum(1)/g[b,1].sum(1); return np.percentile(x,[2.5,97.5])
def line(name,t):
    if len(t)<5: return print(f'{name:38s} n={len(t)}')
    e1,e2=t.nws-t.obs,t.avg-t.obs; c=boot(t); print(f'{name:38s} n={len(t):5d} days={t.day.nunique():3d} measured {t.obs.mean():5.1f} | NWS miss {e1.abs().mean():5.1f} bias {e1.mean():+5.1f} | avg miss {e2.abs().mean():5.1f} bias {e2.mean():+5.1f} | NWS-avg {e1.abs().mean()-e2.abs().mean():+5.2f} [{c[0]:+.1f},{c[1]:+.1f}] NWS closer {(e1.abs()<e2.abs()).mean()*100:3.0f}% avg closer {(e1.abs()>e2.abs()).mean()*100:3.0f}%')
def hits(name,t,x=55):
    for f in('nws','avg'): 
        h=((t[f]>=x)&(t.obs>=x)).sum(); print(f'   {name} {x} mph {f}: caught {h} of {(t.obs>=x).sum()}, false alarms {((t[f]>=x)&(t.obs<x)).sum()}')
def report(t,tag):
    for lead in sorted(t.lead.unique()):
        a=t[t.lead==lead]; print(f'\n=== {tag}, day {lead}')
        for nm,s in(('exposed, all West',a.exposed==True),('exposed, Tahoe',(a.exposed==True)&(a.region=='tahoe')),('exposed, not Tahoe',(a.exposed==True)&(a.region!='tahoe')),('other stations, all West',a.exposed!=True),('other stations, Tahoe',(a.exposed!=True)&(a.region=='tahoe'))):
            x=a[s]; line(nm,x); line('   either forecast 45+',x[(x.nws>=45)|(x.avg>=45)]); hits(nm,x); g=x[(x.nws>=55)&(x.avg<55)]; 
            if len(g): print(f'   NWS 55+, average under 55: {len(g)} place-days on {g.day.nunique()} days; NWS {g.nws.mean():.0f}, average {g.avg.mean():.0f}, measured {g.obs.mean():.0f} (range {g.obs.min():.0f}-{g.obs.max():.0f}); measured 55+ on {(g.obs>=55).sum()}; NWS closer on {((g.nws-g.obs).abs()<(g.avg-g.obs).abs()).sum()}')
        print('-- each exposed station, and Tahoe ones'); 
        for i,x in a[(a.exposed==True)|(a.region=='tahoe')].groupby('id'): line(f"{i} {P.name[ix[i]] if 0 else P['name'][ix[i]][:24]}{'*' if x.exposed.iloc[0]==True else ''}",x)
if __name__=='__main__':
    for tag in sys.argv[1:]: report(table(tag),tag)
