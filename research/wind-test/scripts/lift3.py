from cap import *; from data3 import feats
r=pd.read_csv('/home/user/evmonaha880/tahoe-lift-rulebook/results/baseline_lift_days.csv.gz',low_memory=False); r=r[(r.in_season==1)&(r.date>='2023-11')&(r.date<'2025-10')]
g=pd.read_parquet('lab.parquet'); g['day']=g.day.dt.strftime('%Y-%m-%d')
print(sorted(r.lift.unique())); print(sorted(g[(g.resort=='palisades')].lift.unique()))
import re
AL={'aerialtram':'tram','basetobasegondolatoalpine':'basetobasegondola','basetobasegondolatopalisades':'basetobasegondola','alpinemeadow':'meadow'}
norm=lambda s:(lambda q:AL.get(q,q))(re.sub(r'[^a-z0-9]','',re.sub(r"\b(express|chair|lift|the)\b",'',s.lower())))
f=feats(); lab=g[g.insvc|g.wind|(g.h>0)]; lab=lab.assign(y=np.where(lab.resort.isin(['palisades','mammoth','deervalley']),lab.wind,lab.h>0).astype(int),lf=lab.lift.map(norm))
p=r.assign(resort='palisades',day=r.date,y=(r.held_wind==1).astype(int),lf=r.lift.map(norm))
a=pd.concat([lab[['resort','lf','day','y']],p[['resort','lf','day','y']]]).groupby(['resort','lf','day']).y.max().reset_index()
a=a[a.resort.isin(list(CUT))]; a['live']=a.day>'2026-11'; a=a.merge(f[f.lead<=1],on=['resort','day']); a['wk']=pd.to_datetime(a.day).dt.strftime('%G-%V'); a['res']=a.resort
n=a.groupby(['resort','lf']).y.agg(['sum','size']); keep=n[n['sum']>=15]; print(keep.to_string())
class LW(Warn):
    def k(s,d): return d.resort+np.where(d.avg.round()>=d.res.map(CUT),'+','-')
for res in ('palisades','mammoth','heavenly','kirkwood'):
    L=[l for (q,l) in keep.index if q==res]
    if not L: continue
    t=a[(a.resort==res)&a.lf.isin(L)].copy(); t['resort']=t.lf; D=t[t.live].reset_index(drop=True); t=t[~t.live].reset_index(drop=True); t['me']=t['mean']*t.u; t['mn']=t['mean']*t.v
    C=lowo(t,lambda:Cap(['mean'],2)); W=lowo(t,LW); B=lowo(t,Base); t2=t[t.u.notna()].reset_index(drop=True); c1=lowo(t2,lambda:Cap(['mean'],2)); c2=lowo(t2,lambda:Cap(['mean','me','mn'],2)); print(res,'all lifts: chance',round(1e3*br(t,C),1),'warn',round(1e3*br(t,W),1),'usual',round(1e3*br(t,B),1),'beats warn',boot(t,C,W),'| with direction',round(1e3*br(t2,c2),1),'vs',round(1e3*br(t2,c1),1),boot(t2,c2,c1))
    m=Cap(['mean'],2).fit(t); w=LW().fit(t); b=Base().fit(t); D['p'],D['w'],D['b']=m.p(D),w.p(D),b.p(D)
    print(f"{'lift':22s} holds/days | chance warn usual | beats warn, usual | sum said vs seen | Dec holds/days said, chance warn usual")
    for l in L:
        i=t.lf==l; q=t[i]; z=D[D.lf==l]; print(f'{l:22s} {q.y.sum():3d}/{len(q):3d} | {1e3*br(q,C[i]):.0f} {1e3*br(q,W[i]):.0f} {1e3*br(q,B[i]):.0f} | {boot(q,C[i],W[i]):.2f} {boot(q,C[i],B[i]):.2f} | {C[i].sum():.0f} vs {q.y.sum()} |',f'{z.y.sum()}/{len(z)} {z.p.sum():.1f}, {1e3*br(z,z.p):.0f} {1e3*br(z,z.w):.0f} {1e3*br(z,z.b):.0f}' if len(z) else '-')
    ok=[]
    for l in L:
        j=t.lf==l; q=t[j]; z=D[D.lf==l]
        if boot(q,C[j],W[j])>=.9 and boot(q,C[j],B[j])>=.9 and .8<=C[j].sum()/q.y.sum()<=1.25 and (len(z)<10 or br(z,z.p)<=br(z,z.b)): ok.append(l)
    print(res,'PASS',len(ok),ok)
    if ok:
        T=pd.concat([t,D],ignore_index=True); F=Cap(['mean'],2).fit(T); print('k',round(F.th[2]/F.sd.iloc[0],3),'cap',round(1/(1+np.exp(-F.th[1])),3),{r:round(F.mu.iloc[0]-F.sd.iloc[0]*(F.th[0]+F.th[3+i])/F.th[2],1) for i,r in enumerate(F.R) if r in ok})
        i=t.lf.isin(ok); k=pd.cut(C[i],[0,.05,.1,.2,.3,.5,.7,1]); print(pd.DataFrame({'n':t[i].groupby(k).y.size(),'said':C[i].groupby(k).mean().round(2),'held':t[i].groupby(k).y.mean().round(2)}).T.to_string())
