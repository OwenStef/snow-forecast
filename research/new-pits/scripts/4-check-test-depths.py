import json,sys
from collections import Counter
W={'FC','FCxr','DH','SH','FCso','DHxr'}
for nm in sys.argv[1:]:
    P=[p for p in json.load(open(f'/tmp/pits/{nm}.json')) if len(p['L'])>=4 and p['hs']]
    a=b=wa=wb=n=0;hs=Counter();gap=Counter()
    for p in P:
        hs[max((l['d'] or 0)+(l['h'] or 0) for l in p['L'])>p['hs']+2]+=1
        try:gap[all(abs(x['d']+x['h']-y['d'])<.6 for x,y in zip(p['L'],p['L'][1:]))]+=1
        except TypeError:gap['none']+=1
        B={round(l['d']) for l in p['L'] if l['d']}
        for x in p['X']:
            try:d=float(x['depthTop'])
            except (TypeError,ValueError):continue
            if not 3<d<p['hs']-3 or abs(d-(p['hs']-d))<5: continue
            n+=1;q=p['hs']-d;a+=round(d) in B;b+=round(q) in B
            at=lambda z:any(l['d'] is not None and l['h'] and l['d']-.6<=z<=l['d']+l['h']+.6 and l['g'] in W for l in p['L'])
            wa+=at(d);wb+=at(q)
    print(nm,'tests',n,'on boundary as depth %.2f as height %.2f'%(a/n,b/n),'at weak grain %.2f %.2f'%(wa/n,wb/n),'layers past hs',hs,'contiguous',gap)
