import json,sys,numpy as np,collections as C; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import obs,agree,conc
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3','n3')]
A={r['id']:r for r in json.load(open(sys.argv[1]))}; B={r['id']:r for r in json.load(open(sys.argv[2]))}; D=C.defaultdict(list)
for i,b in B.items():
    p=P[i]; a=A.get(i)
    if not a: continue
    o=obs(p); v=[agree(o,p['hs'],x['L'],x['H']) for x in(a,b)]+[x['H']*x['by']/p['hs']-1 for x in(a,b)]; c=conc(p); k=p['hs']; tol=max(10,.1*k); v+=[any(x['W'][0]*k/x['H']+tol>=l[0] and x['W'][0]*k/x['H']-tol<=l[1] for l in c) if c and x['W'] else (0. if c else np.nan) for x in(a,b)]; v+=[sum(l[1]-l[0] for l in x['L'] if l[2] in 'MC')/x['H'] for x in(a,b)]+[sum(l['h'] for l in p['L'] if str(l['g'])[:2]=='MF')/k]
    for g in('all','all, month %d'%p['m'],p['reg']+(' regObs' if i[:6]=='regobs' else '')): D[g].append(v)
for g,v in sorted(D.items()):
    v=np.array(v,float); d=v[:,1]-v[:,0]; e=np.abs(v[:,3])-np.abs(v[:,2]); m=lambda x:100*np.median(x); print(g.ljust(20),'%4d'%len(v),'types %.1f to %.1f (%+.1f+-%.1f)'%(100*v[:,0].mean(),100*v[:,1].mean(),100*d.mean(),100*d.std()/len(d)**.5),'| depth miss %.0f to %.0f, lean %+.0f to %+.0f, mean change %+.1f+-%.1f'%(m(abs(v[:,2])),m(abs(v[:,3])),m(v[:,2]),m(v[:,3]),100*e.mean(),100*e.std()/len(e)**.5),'| weak %.0f to %.0f n%d'%(100*np.nanmean(v[:,4]) if (~np.isnan(v[:,4])).any() else -1,100*np.nanmean(v[:,5]) if (~np.isnan(v[:,5])).any() else -1,(~np.isnan(v[:,4])).sum()),'| melt share %.0f to %.0f, pits %.0f'%tuple(100*v[:,6:9].mean(0)))
