from fitw import *
def own(w,x):
    g=w.groupby('k'); a=g.avg.mean(); o=g.obs.mean(); n=g.size(); v=g.avg.var(ddof=0); c=(w.obs*w.avg).groupby(w.k).mean()-a*o; b=(c*n+15*v*(o/a))/(v*(n+15)); k=x.k; r=o.reindex(k).values+b.reindex(k).values*(x.avg.values-a.reindex(k).values); return np.where(n.reindex(k).fillna(0).values>=20,r,np.nan)
def part2(q):
    w=load('winter'); x=load('fall'); te=x.fold==q; tek=np.unique(x.k[te]); trk=near(np.unique(w.k[w.fold!=q]),tek,15); tr=w[w.k.isin(trk)]; tt=x[te]; o={}
    mu,sd=tr[TER+DIR].mean(),tr[TER+DIR].std(); b=ridge(design(tr,['avg'],[],mu,sd),tr.obs.values); al=design(w,['avg'],[],mu,sd)@b; bt=design(tt,['avg'],[],mu,sd)@b; o['A1']=bt; o['E near']=borrow(w,tt,al,bt,1); o['E far']=borrow(w,tt,al,bt,15)
    for n in('C tree','C lin'): o[n]=fp(*CAND[n],tr,tt)
    return te.values,o
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as PP
    x=load('fall'); w=load('winter'); x['A0']=x.avg; x['own past (winter)']=own(w,x)
    with PP(4) as ex:
        for te,o in ex.map(part2,range(5)):
            for n,v in o.items(): x.loc[te,n]=v
    x=x[x['own past (winter)'].notna()].copy(); C=['A0','A1','C lin','C tree','E far','E near','own past (winter)']; print('FALL 2026, day before, learned on winter only'); report(x,C)
    s=pd.read_csv('ski12.csv').id; print('\nwithin 12 miles of a ski area'); report(x[x.id.isin(s)],C)
    p=x[x['own past (winter)'].notna()]; m=abs(p['own past (winter)']-p.obs).groupby(p.id).mean(); m1=abs(p.A1-p.obs).groupby(p.id).mean(); print('stations where own past beats A1:',(m<m1).mean().round(3)); mo=p.day.str[:7]; print((abs(p['own past (winter)']-p.obs).groupby(mo).mean()/abs(p.A1-p.obs).groupby(mo).mean()-1).round(3).to_dict(),(abs(p['E near']-p.obs).groupby(mo).mean()/abs(p.A1-p.obs).groupby(mo).mean()-1).round(3).to_dict())
    print('\nRRFS as one more equal member'); G9=[c for c in x if c.startswith(('ecmwf','ncep_','dwd','ukmo','meteof','cma','cmc')) and 'rrfs' not in c]; r=x[x.ncep_rrfs_conus.notna()].copy(); r['with']=r[G9+['ncep_rrfs_conus']].mean(axis=1); ho=r.day>='2026-11-21'
    for nm,z in(('tuning',r[~ho]),('CHECK',r[ho])):
        for c in('avg','with','ncep_rrfs_conus','ncep_hrrr_conus','ncep_nbm_conus'):
            q=z[z[c].notna()]; e=q[c]-q.obs; b=q.obs>=45; print(nm,c,'miss',abs(e).mean().round(3),'bias',e.mean().round(2),'45+ miss',abs(e[b]).mean().round(2),'vs avg',round(100*(abs(e).mean()/abs(q.avg-q.obs).mean()-1),2),'% n',len(q),'corr',np.corrcoef(q[c],q.obs)[0,1].round(3))
    # RRFS and own-past together: correlation is what matters once each station is corrected
    x.to_pickle('big/fall_scored.pkl')
