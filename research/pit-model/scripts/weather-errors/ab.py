# python3 ab.py set old new : layer scores of two runs with the same site code, by season
import sys;sys.path.insert(0,'/tmp/w/py')
from order import *; import numpy as np
from obsfit import grid,sim
s,a,b=sys.argv[1:4];P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))};R={}
for v,f in(('a',a),('b',b)):
    for o in json.load(open(f)):
        p=P[o['id']]
        if len(p['L'])<5: continue
        q=obs(p);G=mg(o['page']);c=lambda L:any(l[2]=='C' and l[0]<100 for l in L)
        R.setdefault(o['id'],{})[v]=(100*np.mean([sim(x,y) for x,y in zip(grid(o['page'],o['H']),grid(q,p['hs']))]),100*(c(o['page'])==c(q)),100*((o['page'][-1][2] in F)==(q[-1][2] in F)),abs(np.log(o['H']/p['hs'])),np.log(o['H']/p['hs']),sum(l[2]=='C' for l in G[1:]),100*c(o['page']))
X=[(i,r) for i,r in R.items() if len(r)==2];mon=lambda i:int(P[i]['t'][5:7])
def show(n,Y):
    if len(Y)<15: return
    A=np.array([r['a'] for _,r in Y]);B=np.array([r['b'] for _,r in Y]);d=B-A;ci=1.96*d.std(0)/len(Y)**.5
    print(f"{n:8s} n{len(Y)} types {A[:,0].mean():.1f}>{B[:,0].mean():.1f} ({d[:,0].mean():+.1f}±{ci[0]:.1f}) crust y/n {A[:,1].mean():.1f}>{B[:,1].mean():.1f} (±{ci[1]:.1f}) base {A[:,2].mean():.1f}>{B[:,2].mean():.1f} | depth |log| median {np.median(A[:,3]):.3f}>{np.median(B[:,3]):.3f} mean {A[:,3].mean():.3f}>{B[:,3].mean():.3f} ({d[:,3].mean():+.3f}±{ci[3]:.3f}) bias {A[:,4].mean():+.3f}>{B[:,4].mean():+.3f} | crusts/pit {A[:,5].mean():.2f}>{B[:,5].mean():.2f} any {A[:,6].mean():.0f}>{B[:,6].mean():.0f}")
show('all',X);show('Nov-Jan',[x for x in X if mon(x[0]) in(10,11,12,1)]);show('Feb',[x for x in X if mon(x[0])==2]);show('Mar',[x for x in X if mon(x[0])==3]);show('Apr+',[x for x in X if mon(x[0]) in(4,5,6)])
