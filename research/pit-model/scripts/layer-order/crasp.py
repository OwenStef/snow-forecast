import sys;sys.path.insert(0,'/tmp/w/py')
from order import *
from collections import defaultdict
D=defaultdict(lambda:defaultdict(list))
# wls reruns some sunny pits at half steepness, so it replaces the same pits elsewhere
own={}
for s in('tw','tv','wlock','wls'):
    P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
    for v in('old','new'):
        for o in json.load(open(f'/tmp/w/ba-{v}-{s}.json')): own.setdefault(o['id'],{'p':P[o['id']]})[v]=o['page']
print(sorted(next(iter(own.values()))['p'].keys()))
def has(L): return any(l[2]=='C' and l[0]<100 for l in L)
def sub(L): return any(l[2]=='C' and 3<=l[0]<100 for l in L)
for x in own.values():
    p=x['p']
    if len(p['L'])<5 or p.get('asp') is None or 'old' not in x: continue
    m=int(p['t'][5:7]) if 't' in p else int(p['d'][5:7]);a=p['asp']%360
    side='N' if a<=67.5 or a>=292.5 else 'S' if 112.5<=a<=247.5 else 'E/W'
    for k in({12:'Dec-Jan',1:'Dec-Jan',2:'Feb',3:'Mar'}.get(m),):
        if k:
            r=obs(p);D[k,side]['r'].append(has(r));D[k,side]['o'].append(has(x['old']));D[k,side]['n'].append(has(x['new']))
for k in sorted(D): print(k,len(D[k]['r']),{n:round(100*sum(v)/len(v)) for n,v in D[k].items()})
