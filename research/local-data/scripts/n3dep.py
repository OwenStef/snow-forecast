import json,numpy as np
P={p['id']:p for p in json.load(open('/tmp/w/n3.json'))}; R=json.load(open('/tmp/w/n1.json'))
for g in('Alps','Scandinavia','Tatras','Pyrenees'):
    q=[(P[r['id']],r) for r in R if P[r['id']]['reg']==g]
    if len(q)<8: continue
    e=np.array([r['H']*r['by']/p['hs']-1 for p,r in q]); f=lambda n,m:print('  ',n,int(m.sum()),'miss %.0f lean %+.0f'%(100*np.median(abs(e[m])),100*np.median(e[m]))) if m.sum()>7 else 0; print(g); f('all',e>-9)
    for k,fn in(('country',lambda p:p['c']),('month',lambda p:p['m']),('height',lambda p:p['el']//400*400),('winter',lambda p:p['y'])):
        v=np.array([str(fn(p)) for p,_ in q]); [f(k+' '+u,v==u) for u in sorted(set(v))]
