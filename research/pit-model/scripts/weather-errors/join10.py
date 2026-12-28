# before and after on the pits not used to choose anything: tv, half of wlock without its sunny pits, wls (sunny, half steepness)
import sys;sys.path.insert(0,'/tmp/w/py');from order import *;import numpy as np
from obsfit import grid,sim
def go(sets,name):
    A={v:[] for v in(0,1)};real=[]
    for s,a,b in sets:
        P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))};X=[{o['id']:o for o in json.load(open(f'/tmp/w/{f}.json'))} for f in(a,b)]
        for i in X[0].keys()&X[1].keys():
            p=P[i]
            if len(p['L'])<5 or s=='wlock' and 135<=p['asp']<=247: continue
            q=obs(p);c=lambda L:any(l[2]=='C' and l[0]<100 for l in L);real.append((p['asp'],c(q),mg(q)))
            for v in(0,1):
                o=X[v][i];A[v].append((100*np.mean([sim(x,y) for x,y in zip(grid(o['page'],o['H']),grid(q,p['hs']))]),100*(c(o['page'])==c(q)),100*((o['page'][-1][2] in F)==(q[-1][2] in F)),100*abs(o['H']/p['hs']-1),c(o['page']),p['asp'],mg(o['page'])))
    B=[np.array([r[:5] for r in A[v]],float) for v in(0,1)];d=B[1]-B[0];ci=1.96*d.std(0)/len(d)**.5;print('\n'+name,len(d),'pits')
    for k,n in enumerate(('layer types that match','crust in the top meter, yes or no','facets or depth hoar at the base')): print(f'{n:40s} before {B[0][:,k].mean():.1f} after {B[1][:,k].mean():.1f} change {d[:,k].mean():+.1f} ({ci[k]:.1f} either way)')
    print(f"{'depth, typical miss without stretch, %':40s} before {np.median(B[0][:,3]):.1f} after {np.median(B[1][:,3]):.1f}")
    for sd,f in(('north',lambda a:np.cos(np.radians(a))>.38),('east or west',lambda a:abs(np.cos(np.radians(a)))<=.38),('south',lambda a:np.cos(np.radians(a))<-.38)):
        w=[i for i,r in enumerate(real) if f(r[0])];print(f'pits with a crust, {sd:20s} real {100*np.mean([real[i][1] for i in w]):.0f} before {100*B[0][w,4].mean():.0f} after {100*B[1][w,4].mean():.0f} (n {len(w)})')
    for v,L in(('real',[r[2] for r in real]),('before',[r[6] for r in A[0]]),('after',[r[6] for r in A[1]])):
        s=stats(L);c=s['buried crusts'];print(f"{v:7s} buried crusts a pit {c/s['pits']:.2f}, with facets on a side {100*(s['facets both']+s['facets one side'])/c:.0f}%, new snow right under one in {100*s['pits: new snow right under a crust']/s['pits']:.1f}% of pits")
go([('tw','s0','s3')],'tuning');go([('tv','v0','v1'),('wlock','w0','w1'),('wls','u3o','u3')],'not used to choose')
