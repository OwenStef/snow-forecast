import json,datetime as D,numpy as np,re
exec(open('/tmp/w/py/dated2.py').read().split("A=[];B=[]")[0])
G={};ages=[]
for o in json.load(open('/tmp/w/datedm.json')):
    ds=o['days'];K=[round(x/864e5) for x in ds['day']];ix={k:i for i,k in enumerate(K)};seen=set()
    for l in o['layers']:
        if skip.search(l['c']) or (l['g'] or '')[:2] in('PP','DF'): continue
        try:hs=float(l['hs']);d=float(l['d'])
        except (TypeError,ValueError): continue
        if d<8 or d>hs or l['date'] in seen: continue
        seen.add(l['date']);at=d/hs*o['H'];x=day(l['date']);ages.append(day(l['t'])-x)
        w=[p for p in o['picks'] if abs(p['at']-at)<=max(10,.1*o['H'])]
        if not w: continue
        p=min(w,key=lambda p:abs(p['at']-at))
        if abs(p['k']-x)>7 or p['k'] not in ix: continue
        k=ix[p['k']];f=max(0,k-max(1,int(p['dry'])));s=slice(f,k)
        kind='crust' if (l['g'] or '')[:2] in('MF','IF') else 'facet/hoar' if (l['g'] or '')[:2] in('FC','DH','SH') else 'other'
        kind+=' rain' if (l['g'] or '')=='IFrc' or 'rain' in l['c'].lower() else ''
        G.setdefault(kind,[]).append((sum(ds['rain'][f:k+1])>=.2,max(ds['hi'][s])>=1,np.mean(ds['t'][s]),min(ds['lo'][s]),p['dry']))
a=np.array(ages);print('usual age guess, median miss',np.median(abs(a-np.median(a))),'within 2',np.mean(abs(a-np.median(a))<=2).round(2),'within 7',np.mean(abs(a-np.median(a))<=7).round(2))
for k,v in G.items():
    v=np.array(v,float);print(f"{k:14s} n{len(v)} rain {100*v[:,0].mean():.0f}% thaw {100*v[:,1].mean():.0f}% either {100*((v[:,0]+v[:,1])>0).mean():.0f}% mean T {np.median(v[:,2]):.1f} low {np.median(v[:,3]):.0f} dry {np.median(v[:,4]):.0f} cold(<-5) {100*(v[:,2]<-5).mean():.0f}%")
al=[]
for o in json.load(open('/tmp/w/datedm.json')):
    ds=o['days'];ix={round(x/864e5):i for i,x in enumerate(ds['day'])}
    for p in o['picks']:
        if p['k'] in ix:
            k=ix[p['k']];f=max(0,k-max(1,int(p['dry'])));al.append((sum(ds['rain'][f:k+1])>=.2,max(ds['hi'][f:k] or [-9])>=1,np.mean(ds['t'][f:k] or [0])<-5))
print('all picks: rain, thaw, cold',np.mean(np.array(al,float),0).round(2),len(al))
