import json,re,datetime as D,numpy as np
E=D.date(1970,1,1);day=lambda s:(D.date.fromisoformat(s)-E).days
skip=re.compile(r'since|storm snow|new snow|snow from|column|SF|of col|snowfall|storm',re.I)
A=[];B=[];seen=set();n=0
for o in json.load(open('/tmp/w/datedm.json')):
    for l in o['layers']:
        if skip.search(l['c']) or (l['g'] or '')[:2] in('PP','DF'): continue
        try:hs=float(l['hs']);d=float(l['d'])
        except (TypeError,ValueError): continue
        if d<8 or d>hs or (o['id'],l['date']) in seen: continue
        seen.add((o['id'],l['date']));n+=1;at=d/hs*o['H'];H=o['H'];x=day(l['date'])
        i=min(range(len(o['h'])),key=lambda i:abs(H-o['h'][i]-at)) # snow right above the layer
        above=min(i+1,len(o['h'])-1);A.append(day(l['t'])-o['age'][above]-x)
        w=[p for p in o['picks'] if abs(p['at']-at)<=max(10,.1*H)]
        if w:
            p=min(w,key=lambda p:abs(p['at']-at));B.append((p['k']-x,p['dry'],l['g'],l['c'][:50],l['t'],l['date'],p['kind']))
A=np.array(A);b=np.array([y[0] for y in B]);print(n,'dated layers');q=lambda a:f"n {len(a)} median {np.median(a):+.0f}, within 2 days {100*np.mean(abs(a)<=2):.0f}%, 4 days {100*np.mean(abs(a)<=4):.0f}%, 7 days {100*np.mean(abs(a)<=7):.0f}%, median miss {np.median(abs(a)):.0f}"
print('snow at the same share of the depth:',q(A));print('nearest listed weak layer:',q(b))
print('  date lies in the listed dry spell or within 2 days of its end:',f"{100*np.mean([-(y[1]+2)<=-y[0]<=2 for y in B]):.0f}%")
rng=np.random.default_rng(1)
if __name__=='__main__':
    for y in sorted(B,key=lambda y:-abs(y[0]))[:12]: print(y)
json.dump(B,open('/tmp/w/datedb.json','w'))
