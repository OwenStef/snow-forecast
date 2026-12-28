# how well a pit from another winter in the same region does, and the best fixed depth for the first weak layer, on the choosing pits
import json,sys,random,numpy as np,collections as C; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import obs,conc,agree
A=json.load(open('edev3.json')); r=random.Random(1); da=lambda a,b:min(abs(a-b)%360,360-abs(a-b)%360)
for g in('BC coast','Scandinavia','Alps etc','South'):
    P=[p for p in A if p['reg']==g]; t=[];d=[]
    for p in P:
        q=[x for x in P if x['y']!=p['y'] and x['m']==p['m'] and abs(x['el']-p['el'])<400 and (p['flat'] or x['flat'] or da(x['asp'],p['asp'])<=45)]
        for x in r.sample(q,min(3,len(q))): t.append(agree(obs(p),p['hs'],obs(x),x['hs'])); d.append(abs(x['hs']-p['hs'])/p['hs'])
    W=[(p,conc(p)) for p in P]; W=[z for z in W if z[1]]; o=[]
    for z in(.35,.4,.45,.5,.55,.6,.65):
        h=[[abs(0)+z*p['hs']+max(10,.1*p['hs'])>=l[0] and z*p['hs']-max(10,.1*p['hs'])<=l[1] for l in c] for p,c in W]; o.append('%.2f: %.2f/%.2f'%(z,np.mean([any(x) for x in h]),np.mean(sum(h,[]))))
    print(g.ljust(12),len(P),'other winter: types %.3f depth %.0f%%'%(np.mean(t),100*np.median(d)),'| marked in',len(W),' '.join(o))
