import json,sys,numpy as np,collections as C; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import *
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3')]
D=C.defaultdict(list)
for r in json.load(open('d1.json')): p=P[r['id']]; D[p['reg']].append((agree(obs(p),p['hs'],r['O'],r['H']),agree(obs(p),p['hs'],r['L'],r['H'])))
for g,v in D.items(): print(g.ljust(12),len(v),np.mean(v,0).round(3))
