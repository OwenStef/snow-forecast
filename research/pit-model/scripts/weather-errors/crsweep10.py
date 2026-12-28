import sys;sys.path.insert(0,'/tmp/w/py')
from order import *; import os,numpy as np
from obsfit import grid,sim
tag=sys.argv[1];sets=sys.argv[2].split(',');dirs=dict(tw='r10/gtw',tv='r10/gtv',wlock='r10/gwlock',ext='r10/gext',sou='r10/shalf')
half={p['id'] for p in json.load(open('/tmp/w/wls.json'))} if 'wls' not in sets else set()
for kc in sys.argv[3:]:
    R={}
    for s in sets:
        os.system(f"cd /tmp/w; PIT={__import__('os').environ.get('KD','/tmp/w/knob')}/public/pit/ KNOB='{{\"KC\":{kc}}}' node layk.mjs {s} {dirs[s]} ck{__import__('os').getpid()}.json >/dev/null");P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
        for o in json.load(open(f'/tmp/w/ck{os.getpid()}.json')):
            p=P[o['id']]
            if len(p['L'])<5 or p.get('asp') is None: continue
            a=p['asp']%360;k='N' if a<=67.5 or a>=292.5 else 'S' if 112.5<=a<=247.5 else 'E/W';q=obs(p);h=lambda L:any(l[2]=='C' and l[0]<100 for l in L)
            m=mg(o['page']);g=mg(q);cr=lambda L:sum(l[2]=='C' for l in L[1:])
            R.setdefault(k,[]).append((h(q),h(o['page']),np.mean([sim(x,y) for x,y in zip(grid(o['page'],o['H']),grid(q,p['hs']))]),cr(g),cr(m)))
    print(tag,kc,' | '.join(f"{k} n{len(v)} real {100*np.mean([x[0] for x in v]):.0f} model {100*np.mean([x[1] for x in v]):.0f} right {100*np.mean([x[0]==x[1] for x in v]):.1f} types {100*np.mean([x[2] for x in v]):.1f} per pit {np.mean([x[3] for x in v]):.2f}/{np.mean([x[4] for x in v]):.2f}" for k,v in sorted(R.items())))
