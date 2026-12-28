import json,math,collections as C,random,zlib
P=json.load(open('/mnt/project-files/pit-model/pits-elsewhere.json')); LK=set(json.load(open('/mnt/project-files/pit-model/locked.json'))['pits'])
AS=dict(zip('N NE E SE S SW W NW'.split(),range(0,360,45)))
def num(x):
    try:return float(x)
    except: return None
def reg(la,lo,c):
    if la<0: return 'South'
    if lo<-140 and la>50 or (la>54.5 and lo<-129): return 'Alaska'
    if -141<lo<-112 and la>48.9: return 'BC coast' if lo<-121 else 'BC interior' if lo<-116.9 else 'Rockies'
    if -100<lo<-60: return 'East'
    if -26<lo<-12 and la>60: return 'Iceland'
    if 4<lo<33 and la>57: return 'Scandinavia'
    if -10<lo<30 and 36<la<49: return 'Alps etc'
    if 128<lo<147 and 30<la<47: return 'Japan'
    return 'Other'
out=[];why=C.Counter();seen=set()
for p in P:
    if p['id'] in LK or not p['t'] or not p.get('pos'): why['no place']+=1; continue
    la,lo=map(float,p['pos'].split())
    m=int(p['t'][5:7]); Y=int(p['t'][:4]); S=la<0
    y=Y if S else Y-(m<9)
    if not 2017<=y<=2024 or m not in((6,7,8,9,10) if S else(12,1,2,3,4)): why['date']+=1; continue
    el,hs,sl,asp=num(p['el']),num(p['hs']),num(p.get('sl')),AS.get(p.get('as'))
    if el is None or hs is None or asp is None: why['fields']+=1; continue
    if sl is None or not 15<=sl<=45: why['slope']+=1; continue
    L=[l for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    if len(L)<5 or not 40<=hs<=400 or sum(num(l['h']) for l in L)<.85*hs: why['depth/layers']+=1; continue
    dec=min((len(x.split('.')[1].rstrip('0')) if '.' in x else 0) for x in p['pos'].split())
    if dec<3: why['coords']+=1; continue
    if not 50<el<4500: why['elev']+=1; continue
    k=(round(la,3),round(lo,3),p['t'][:10],asp)
    if k in seen: why['dup']+=1; continue
    seen.add(k); cell=f'{math.floor(la*4)},{math.floor(lo*2)}'
    out.append(dict(id=p['id'],t=p['t'],y=y,m=m,S=S,lat=la,lon=lo,el=el,asp=asp,sl=sl,hs=hs,cell=cell,reg=reg(la,lo,p['c']),c=p['c'],wl=p.get('wl'),X=p['X'],L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in L]))
print(why,len(out))
for o in out: o['dev']=zlib.crc32(o['cell'].encode())%10<4
random.Random(7).shuffle(out); c=C.Counter(); r=[]
for o in out:
    k=(round(o['lat'],1),round(o['lon'],1),o['y'])
    if c[k]<4: c[k]+=1; r.append(o)
print(len(r))
for g in C.Counter(o['reg'] for o in r): q=[o for o in r if o['reg']==g]; print(g,len(q),'dev',sum(o['dev'] for o in q),'cells',len({o['cell'] for o in q}),C.Counter(o['c'] for o in q).most_common(4))
d=C.Counter(); dev=[]
for o in r:
    if o['dev'] and d[o['reg']]<60: d[o['reg']]+=1; dev.append(o)
print('dev',len(dev),d); json.dump(r,open('/tmp/w/else.json','w')); json.dump(dev,open('/tmp/w/edev.json','w'))
