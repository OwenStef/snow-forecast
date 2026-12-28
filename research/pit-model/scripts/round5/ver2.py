import json,numpy as np
V=json.load(open('/tmp/w/ver.json')); O={o['id']:o for o in json.load(open('/tmp/w/fin-ver.json'))}; a=[[],[]];b=[[],[]]
for k,(H,z) in V.items():
    o=O.get(k)
    if not o or '1' not in o: print(k,'none'); continue
    q=o['1']; h=H or q['H']; W=[x*h for x in q['z']]; t=max(10,.1*h); F=[.25*h,.5*h,.75*h]; hit=[abs(w-z)<=t for w in W]; a[0].append(hit[:1]==[True]); a[1].append(any(hit)); b[0].append(abs(.6*h-z)<=t); b[1].append(any(abs(f-z)<=t for f in F)); print(k,'depth',H,round(q['H']),'layer at',z,'picks',[round(w) for w in W],['-','HIT'][any(hit)],hit.index(True)+1 if any(hit) else '')
print('model first',np.mean(a[0]),'any',np.mean(a[1]),'| fixed first',np.mean(b[0]),'any',np.mean(b[1]),len(a[0]))
