# Maine: old + new records together (old ones shifted), every week left out in turn; and live curve against refit on last winter + December
from me2 import *; import json,subprocess
K,T=.191,.868; SITE={'sugarloaf':'sugarloaf','sundayriver':'sunday-river'}
def go(r):
    o=pd.read_pickle('sl/A.pkl' if r=='sugarloaf' else 'sr/A.pkl'); o=o[o.y.notna()].drop(columns=[c for c in('gust','s850','s925','d850') if c in o]).merge(est(r)[['day','est']],on='day').rename(columns={'est':'x'}); o['y']=o.y.astype(int); o=o[o.x.notna()]; o['lift']=o.lift.replace({'Jordan Express':'Jordan Express (old)'}); o['wk']=pd.to_datetime(o.day).dt.strftime('%G%V'); o['old']=1
    q=g[g.resort==r].copy(); q['lift']=q.lift.replace(MAP[r]); q['old']=0; q['x']=np.where(q.dec&q.x1.notna(),q.x1,q.x); hs=q.groupby('lift').y.sum(); L=[l for l in sorted(set(o.lift)&set(hs.index)) if hs[l]>=8]+(['Jordan 8'] if r=='sundayriver' else [])
    c=['lift','day','y','x','wk','old']; A=pd.concat([q[q.lift.isin(L)][c],o[o.lift.isin(L)][c]]).reset_index(drop=True); F=folds(A.wk.values); p,u=np.zeros(len(A)),np.zeros(len(A))
    for f in np.unique(F):
        i=F!=f; t=A[i]; s,m=fs(t[t.old==0],t[t.old==1],L); z=A[~i]; p[~i]=pr(m,z.assign(x=z.x-s*z.old)); k=t.assign(k=t.lift+t.old.astype(str)).groupby('k').y.mean(); u[~i]=(z.lift+z.old.astype(str)).map(k).fillna(t.y.mean())
    s,m=fs(A[A.old==0],A[A.old==1],L); y=A.y.values; w=A.wk.values; dc=(A.day>'2026-10').values; R=[]
    for l in L:
        i=(A.lift==l).values; n=i&(A.old==0).values&~dc; j=i&dc; B=lambda i:boot((u[i]-y[i])**2-(p[i]-y[i])**2,w[i]); R.append(dict(lift=l,all_holds=y[i].sum(),all_days=i.sum(),beats_all=B(i),said=round(p[i].sum(),1),new_holds=y[n].sum(),new_said=round(p[n].sum(),1),beats_new=B(n),dec=f'{y[j].sum()}/{j.sum()} said {p[j].sum():.1f}',dbr=round(((p[j]-y[j])**2).mean(),4) if j.any() else None,dus=round(((y[n].mean()-y[j])**2).mean(),4) if j.any() else None,mid=round(m[2][l],1)))
    out=f'{r} shift {s} k,top {np.round(m[:2],3)}\n'+pd.DataFrame(R).to_string()
    # any
    d=q.groupby('day').agg(n=('y','sum'),k=('y','size'),x=('x','first'),wk=('wk','first')).reset_index(); d=d[d.k>=3].reset_index(drop=True); d['y']=(d.n>=2).astype(int); N={'Aurora Peak Quad':'Aurora Quad','Barker':'Barker 6'}
    fn=f'li_{r}'; open('/tmp/w/'+fn+'.mjs','w').write(open('/tmp/w/live.mjs').read().replace('livein',fn+'_in').replace('liveout',fn+'_out')); json.dump([[SITE[r],v] for v in d.x],open(fn+'_in.json','w')); subprocess.run(['node',fn+'.mjs'],check=True); lv=json.load(open(fn+'_out.json')); d['live']=[v['any']/100 for v in lv]
    from scipy.optimize import minimize_scalar; fm=lambda t:minimize_scalar(lambda a:ll(t.y.values,T*sg(K*(t.x.values-a))).sum(),bounds=(5,60),method='bounded').x; F=folds(d.wk.values); d['p']=0.
    for f in np.unique(F): i=F!=f; d.loc[~i,'p']=T*sg(K*(d.x[~i]-fm(d[i])))
    yy=d.y.values; out+=f"\nany: seen {yy.sum()}/{len(d)} live said {d.live.sum():.1f} brier {((d.live-yy)**2).mean():.4f} | refit said {d.p.sum():.1f} brier {((d.p-yy)**2).mean():.4f} | refit better {boot((d.live.values-yy)**2-(d.p.values-yy)**2,d.wk.values)} mid {fm(d):.1f}"
    lm={(a,k):v[1]/100 for a,b in zip(d.day,lv) for k,v in [(k,(0,x)) for k,x in b['lifts'].items()]}; A['live']=[lm.get((a,N.get(l,l)),np.nan) for a,l in zip(A.day,A.lift)]; i=(A.old==0).values&A.live.notna().values; out+=f"\nlifts shown now: seen {y[i].sum()} live said {A.live[i].sum():.1f} brier {((A.live[i]-y[i])**2).mean():.4f} | refit said {p[i].sum():.1f} brier {((p[i]-y[i])**2).mean():.4f} | refit better {boot((A.live[i].values-y[i])**2-(p[i]-y[i])**2,w[i])}"
    return out
from pal import sg
for x in Parallel(2)(delayed(go)(r) for r in MAP): print(x)
