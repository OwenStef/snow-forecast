# the final score of round 2, once: the page as it is (main) and the new version, on the locked pits
import json,sys,numpy as np,collections as C; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import obs,conc,agree
P={p['id']:p for p in json.load(open('/tmp/w/ef2a.json'))}; D=[r for r in json.load(open('/tmp/w/f2.json')) if r['id'] in P]; FX={'BC coast':.35,'Scandinavia':.35,'Alps etc':.4,'South':.5,'BC interior':.35,'Rockies':.5,'Alaska':.5}; rng=np.random.default_rng(0)
print(len(D),'of',len(P)); out=[]
for g in list(FX)+['Switzerland, France, Austria, Italy','Northern Spain','all']:
    q=[r for r in D if g=='all' or P[r['id']]['reg']==g or g[:3]=='Swi' and P[r['id']]['c'] in('CH','FR','AT','IT','DE') or g[:3]=='Nor' and P[r['id']]['c']=='ES']; e=[];ty=[];W=[]; cell=[]
    if not q: continue
    for r in q:
        p=P[r['id']]; e.append((r['H']*r['by']-p['hs'])/p['hs']); ty.append((agree(obs(p),p['hs'],r['O'],r['H']),agree(obs(p),p['hs'],r['L'],r['H']))); c=conc(p); cell.append(p['cell'])
        if c:
            k=p['hs']/r['H']; tol=max(10,.1*p['hs']); h=lambda a:[a+tol>=l[0] and a-tol<=l[1] for l in c]; f=FX.get(p['reg'],.45)*p['hs']; W.append([h(r['W0'][0]*k) if r['W0'] else [False]*len(c),h(r['W'][0]*k) if r['W'] else [False]*len(c),h(f),h(.6*p['hs']),[any(h(x*k)[i] for x in r['W']) for i in range(len(c))]])
    e=np.array(e); ty=np.array(ty); d=ty[:,1]-ty[:,0]; s='%s n%d depth %.0f%% lean %+.0f | types page %.2f new %.2f (%+.3f+-%.3f)'%(g.ljust(12),len(q),100*np.median(abs(e)),100*np.median(e),*ty.mean(0),d.mean(),d.std()/len(d)**.5)
    if W:
        pit=[np.mean([any(w[j]) for w in W]) for j in range(5)]; lay=[np.mean(sum((w[j] for w in W),[])) for j in range(5)]; s+=' | weak in %d pits: page %.2f new %.2f fixed %.2f (60%%: %.2f) three %.2f | per layer %.2f %.2f %.2f (%.2f) %.2f'%(len(W),*pit,*lay)
    print(s)
