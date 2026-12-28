import sys; sys.argv=['x','2025','ifs,cmc_gem_hrdps,ncep_gfs013,dwd_icon']
from sh2 import *; import shev
A=sys.argv[2].split(','); D=[]; y=2025
for i,p in P.items():
    ob=[((dt.date.fromisoformat(d)-dt.date(y,10,1)).days-1,v) for d,v in p['obs'].items() if d[:4]=='2026' and v>=100]
    if ob:
        X={m:day(m,i,y) for m in A}
        if all(X.values()): D.append((X,ob,p['lon'],i))
v=np.array([v for d in D for _,v in d[1]]); g=np.array([d[3] for d in D for _ in d[1]]); print(len(D),'courses',len(v),'surveys')
E={}
def ev(n,fn):
    s=np.array([o[min(j,len(o)-1)] for d in D for o in [fn(d)] for j,_ in d[1]]); e=(s-v)/v; E[n]=e; print(n.ljust(38),'miss %.1f mean %.1f lean %+.0f within third %.2f'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e),np.mean(abs(e)<1/3)))
ev("today's page (ECMWF, old rule)",lambda d:shev.cur(f"sh/ifs/{d[3]}_{y}.npz",P[d[3]]['el'],old=True,mf=1)[0]); ev('ECMWF, new rule, height',lambda d:pred(d[0],['ifs'],'ifs')); ev('four models',lambda d:pred(d[0],A,'ifs')); ev('ECMWF+ICON+GFS',lambda d:pred(d[0],['ifs','dwd_icon','ncep_gfs013'],'ifs')); ev('HRDPS+ICON',lambda d:pred(d[0],['cmc_gem_hrdps','dwd_icon'],'ifs'))
for m in A: ev('   '+m+' water',lambda d:pred(d[0],[m],'ifs'))
u=sorted(set(g)); I={i:np.where(g==i)[0] for i in u}; r=np.random.default_rng(0); f=lambda x:np.array([100*np.median(abs(x)),100*np.mean(np.minimum(1,abs(x)))]); k=list(E); B=[]
for _ in range(1000): q=np.concatenate([I[i] for i in r.choice(u,len(u))]); B.append(np.r_[f(E[k[2]][q])-f(E[k[0]][q]),f(E[k[2]][q])-f(E[k[1]][q]),f(E[k[3]][q])-f(E[k[1]][q])])
print('95%: four minus today (miss, mean); four minus ECMWF new; three minus ECMWF new',np.percentile(B,[2.5,97.5],axis=0).round(1).T.tolist())
