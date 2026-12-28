import json,sys,numpy as np,collections as C; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import *
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3','n3')]
A={r['id']:r for r in json.load(open(sys.argv[1]))}; B={r['id']:r for r in json.load(open(sys.argv[2]))}
def reg(p):
    r=p['reg']
    if r=='Alps etc': return 'Alps older' if p['lon']>4 and p['c'] in('CH','FR','AT','IT') else 'Spain, Bulgaria'
    return r+(' regObs' if p['id'][:6]=='regobs' else '')
def cnt(L,H,top=None): # L top down [top,bot,kind]; new snow right under a crust, crusts, crusts with facets beside
    k=[l[2] for l in L]; n=len(k); f=set('XFDS'); cr=[i for i in range(n) if k[i]=='C' and 0<i<n-1]
    return [any(k[i]=='C' and k[i+1]=='N' for i in range(n-1)),len(cr),sum(k[i-1] in f or k[i+1] in f for i in cr)]
sh=lambda L,H,c:sum(l[1]-l[0] for l in L if l[2]==c)/H
D=C.defaultdict(list)
for i,a in A.items():
    p=P.get(i); b=B.get(i)
    if not p or not b: continue
    o=obs(p); T=[(x[0],x[1],x[2]) for x in o]; D[reg(p)].append([agree(o,p['hs'],a['L'],a['H']),agree(o,p['hs'],b['L'],b['H'])]+sum([cnt(*z)+[sh(*z,'M'),sh(*z,'C')] for z in((T,p['hs']),(a['L'],a['H']),(b['L'],b['H']))],[]))
print('region n | types main, new, diff | new snow under crust pits/main/new | crusts with facets beside pits/main/new | crusts a pit | melted share | crust share')
for g,v in sorted(D.items(),key=lambda z:-len(z[1])):
    v=np.array(v,float); d=v[:,1]-v[:,0]
    if len(v)<15: continue
    c=lambda k:'/'.join('%2.0f'%(100*v[:,2+5*j+k].mean()) for j in range(3)); print(g.ljust(20),len(v),'| %.1f %.1f %+.1f+-%.1f'%(100*v[:,0].mean(),100*v[:,1].mean(),100*d.mean(),100*d.std()/len(v)**.5),'|',c(0),'|','/'.join('%2.0f'%(100*v[:,4+5*j].sum()/max(1,v[:,3+5*j].sum())) for j in range(3)),'|','/'.join('%.1f'%v[:,3+5*j].mean() for j in range(3)),'|',c(3),'|',c(4))
