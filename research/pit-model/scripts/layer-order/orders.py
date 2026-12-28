# Layer orders and scores before and after the layers are named together: python3 orders.py (reads ba-old-*.json and ba-new-*.json from lay.mjs)
import sys;sys.path.insert(0,'/tmp/w/py')
from order import *; import numpy as np
from obsfit import grid,sim
def score(sets):
    R={k:[] for k in('real','old','new')};T={k:[] for k in('old','new')};C={k:[] for k in('old','new')};B={k:[] for k in('old','new')}
    for s in sets:
        P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
        for v in('old','new'):
            for o in json.load(open(f'/tmp/w/ba-{v}-{s}.json')):
                p=P[o['id']]
                if len(p['L'])<5: continue
                q=obs(p);R[v].append(mg(o['page']))
                if v=='old': R['real'].append(mg(q))
                T[v].append(np.mean([sim(a,b) for a,b in zip(grid(o['page'],o['H']),grid(q,p['hs']))]))
                C[v].append(any(l[2]=='C' and l[0]<100 for l in o['page'])==any(l[2]=='C' and l[0]<100 for l in q)); B[v].append((o['page'][-1][2] in F)==(q[-1][2] in F))
    print('\n',sets,len(R['real']),'pits')
    has=lambda L,a,b:any(x[2]==a and y[2]==b for x,y in zip(L,L[1:]))
    for name,f in(('new snow right under a crust, % of pits',lambda L:has(L,'C','N')),('new snow right under rounds, % of pits',lambda L:has(L,'R','N')),('depth hoar right on facets, % of pits',lambda L:has(L,'D','F'))): print(f'{name:45s}',*[f"{k} {100*np.mean([f(L) for L in R[k]]):.1f}" for k in R])
    st={k:stats(R[k]) for k in R};
    for n,k in(('both sides','facets both'),('one side','facets one side'),('neither','facets neither')): print(f'buried crusts with facets: {n:18s}',*[f"{v} {100*st[v][k]/st[v]['buried crusts']:.0f}" for v in R])
    print(f"{'buried crusts a pit':45s}",*[f"{v} {st[v]['buried crusts']/st[v]['pits']:.2f}" for v in R]);print(f"{'layers a pit, median':45s}",*[f"{v} {np.median([len(L) for L in R[v]]):.0f}" for v in R])
    for n,D in(('layer types that match',T),('crust in the top meter, yes or no',C),('facets or depth hoar at the base',B)):
        a,b=np.array(D['old'],float),np.array(D['new'],float);e=b-a;print(f'{n:45s} old {100*a.mean():.1f} new {100*b.mean():.1f} change {100*e.mean():+.1f} ({196*e.std()/len(e)**.5:.1f} either way)')
score(('tw',));score(('tv','wlock'));score(('tw','tv','wlock'));score(('wls',));score(('snx',))
