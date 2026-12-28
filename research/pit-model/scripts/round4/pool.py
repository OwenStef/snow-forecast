# every western pit that says which layer was the concern, with looser rules than before: for weak layers only
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *; import math,zlib
P=json.load(open('/tmp/w/pits.json')); S=[s for s in json.load(open('/tmp/w/stn.json')) if s['stateCode'] in('CO','UT','WY','MT','ID','WA','OR','CA','NV','NM','AZ')]; AS=dict(zip('N NE E SE S SW W NW'.split(),range(0,360,45)))
def num(x):
    try:return float(x)
    except: return None
out=[];why=C.Counter();seen=set()
for p in P:
    if p['c']!='US' or not p['t'] or not p.get('pos') or p['r'] not in('CO','UT','WY','MT','ID','WA','OR','CA','NV','NM','AZ'): why['place']+=1; continue
    y=int(p['t'][:4])-(p['t'][5:7]<'09'); m=int(p['t'][5:7])
    if y<2017 or m not in(11,12,1,2,3,4): why['date']+=1; continue
    el,hs,sl,asp=num(p['el']),num(p['hs']),num(p.get('sl')),AS.get(p.get('as'))
    if el is None or not 1000<el<4300 or hs is None or not 40<=hs<=450: why['height or depth']+=1; continue
    if asp is None: why['aspect']+=1; continue
    L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    q=dict(id=p['id'],t=p['t'],y=y,m=m,el=el,asp=asp,sl=sl if sl and 10<=sl<=50 else 30,hs=hs,r=p['r'],X=p['X'],L=L)
    if len(L)<3 or not conc(q): why['no layer of concern']+=1; continue
    la,lo=map(float,p['pos'].split()); n=sorted((math.hypot((la-s['latitude'])*111.2,(lo-s['longitude'])*111.2*math.cos(math.radians(la))),s['stationTriplet']) for s in S if abs(s['latitude']-la)<.4 and abs(s['longitude']-lo)<.5)[:4]; n=[x for x in n if x[0]<25]
    if not n: why['no station']+=1; continue
    k=(round(la,3),round(lo,3),p['t'][:10],asp)
    if k in seen: why['same pit']+=1; continue
    seen.add(k); q.update(lat=la,lon=lo,st=[[a,b] for a,b in n],half=zlib.crc32(n[0][1].encode())%10<4); out.append(q)
u=set()
for s in('test','fresh','last'): u|={p['id'] for p in json.load(open(f'/tmp/w/{s}.json'))}
print(why); print(len(out)); new=[p for p in out if p['id'] not in u]
print('tuning stations, winters to 2020',sum(p['half'] and p['y']<=2020 for p in out),'| test stations, 2021 on, unused',sum(not p['half'] and p['y']>=2021 for p in new),'| used in tests',len(out)-len(new)); print(C.Counter((p['half'],p['y']) for p in new)); print(C.Counter(p['r'] for p in out).most_common()); print(C.Counter(l[2] for p in out for l in conc(p)))
json.dump(out,open('/tmp/w/pool.json','w'))
