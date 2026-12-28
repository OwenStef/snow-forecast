import json,math,collections as C,random,zlib
P=json.load(open('/tmp/w/pits.json')); S=json.load(open('/tmp/w/stn.json'))
AS=dict(zip('N NE E SE S SW W NW'.split(),range(0,360,45)))
S=[s for s in S if s['stateCode'] in('CO','UT','WY','MT','ID','WA','OR','CA','NV','NM','AZ')]
def dist(a,b,c,d): return math.hypot((a-c)*111.2,(b-d)*111.2*math.cos(math.radians(a)))
def num(x):
    try:return float(x)
    except: return None
out=[];why=C.Counter();seen=set()
for p in P:
    if p['c']!='US' or not p['t'] or not p.get('pos') or p['r'] not in('CO','UT','WY','MT','ID','WA','OR','CA','NV','NM','AZ'): why['place']+=1; continue
    y=int(p['t'][:4])-(p['t'][5:7]<'09'); m=int(p['t'][5:7])
    if not 2017<=y<=2024 or m not in(12,1,2,3,4): why['date']+=1; continue
    el=num(p['el']); hs=num(p['hs']); sl=num(p.get('sl')); asp=AS.get(p.get('as'))
    if el is None or hs is None or asp is None: why['fields']+=1; continue
    if sl is None or not 15<=sl<=45: why['slope']+=1; continue
    L=[l for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    cov=sum(num(l['h']) for l in L)
    if len(L)<5 or not 40<=hs<=400 or cov<0.85*hs: why['not full depth or too few layers']+=1; continue
    la,lo=map(float,p['pos'].split())
    dec=min(len(x.split('.')[1].rstrip('0')) for x in p['pos'].split() if '.' in x) if '.' in p['pos'] else 0
    if dec<3: why['coords']+=1; continue
    if not 1000<el<4300: why['elev']+=1; continue
    n=sorted((dist(la,lo,s['latitude'],s['longitude']),s) for s in S if abs(s['latitude']-la)<.4 and abs(s['longitude']-lo)<.5) if 0 else sorted(((dist(la,lo,s['latitude'],s['longitude']),s['stationTriplet']) for s in S if abs(s['latitude']-la)<.4 and abs(s['longitude']-lo)<.5))[:4]
    n=[x for x in n if x[0]<25]
    if not n: why['no station']+=1; continue
    k=(round(la,3),round(lo,3),p['t'][:10],asp)
    if k in seen: why['dup']+=1; continue
    seen.add(k)
    out.append(dict(id=p['id'],t=p['t'],y=y,m=m,lat=la,lon=lo,el=el,asp=asp,sl=sl,hs=hs,st=[[a,b] for a,b in n],r=p['r'],op=p.get('op'),wl=p.get('wl'),X=p['X'],L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in L]))
print(why); print(len(out)); print(C.Counter(o['y'] for o in out)); print(C.Counter(o['r'] for o in out)); print(C.Counter(o['asp'] for o in out)); print(C.Counter(o['m'] for o in out))
# places are split by nearest station, winters by year, so a test pit shares neither with a tuning pit
for o in out: o['half']=zlib.crc32(o['st'][0][1].encode())%10<4 # 40% of stations tune
dev=[o for o in out if o['half'] and o['y'] in(2018,2019,2020)]; test=[o for o in out if not o['half'] and o['y'] in(2021,2022,2023,2024)]
print('dev',len(dev),len({o['st'][0][1] for o in dev}),'test',len(test),len({o['st'][0][1] for o in test}))
def pick(L,n,per):
    random.Random(5).shuffle(L); c=C.Counter(); r=[]
    for o in L:
        k=(o['st'][0][1],o['y'])
        if c[k]<per: c[k]+=1; r.append(o)
    return r[:n]
d=pick(dev,200,4); t=pick(test,600,4)
print(len(d),len(t),C.Counter(o['r'] for o in d),C.Counter(o['r'] for o in t),C.Counter(o['asp'] for o in t),C.Counter(o['y'] for o in t))
json.dump(out,open('/tmp/w/good.json','w')); json.dump(d,open('/tmp/w/dev.json','w')); json.dump(t,open('/tmp/w/test.json','w'))
