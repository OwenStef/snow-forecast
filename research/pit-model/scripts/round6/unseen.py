import sys; sys.path.insert(0,'/tmp/w/py')
from score import *; import csv,collections
used={r['id'] for r in csv.DictReader(open('/mnt/project-files/pit-model/training/pits-we-have.csv'))}
used|={p['id'] for p in json.load(open('pool.json'))}
AS=dict(zip('N NE E SE S SW W NW'.split(),range(0,360,45)))
def num(x):
    try:return float(x)
    except: return None
w=collections.Counter()
for p in json.load(open('pits.json')):
    if p['c']!='US' or not p['t'] or not p.get('pos') or p['id'] in used: continue
    y=int(p['t'][:4])-(p['t'][5:7]<'09')
    if y<2017: continue
    L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    hs=num(p['hs']);el=num(p['el']);r=[]
    if len(L)<3: r=['few layers']
    elif not conc(dict(X=p['X'],L=L,hs=hs or 150)): r=['no concern']
    else:
        if hs is None: r.append('no depth')
        elif not 40<=hs<=450: r.append('thin/deep')
        if el is None: r.append('no elev')
        if AS.get(p.get('as')) is None: r.append('no aspect')
        if not r: r=['other '+(p['r'] or '?')[:3]+(' offseason' if p['t'][5:7] not in('11','12','01','02','03','04') else '')]
    w[' + '.join(r)]+=1
print(sum(w.values()));print(w.most_common(25))
