import json,math,zlib,collections as C; exec(open('/tmp/w/sel.py').read().split("out=[]")[0])
old={p['id']:s for s in('edev','edev2') for p in json.load(open(f'/tmp/w/{s}.json'))}; f1={p['id'] for p in json.load(open('/tmp/w/efin1.json'))}; O=[]; w=C.Counter()
for p in P:
    if p['id'] in LK or not p['t'] or not p.get('pos'): continue
    la,lo=map(float,p['pos'].split()); S=la<0; m=int(p['t'][5:7]); Y=int(p['t'][:4]); y=Y if S else Y-(m<9)
    if not 2017<=y<=2024 or m not in((6,7,8,9,10) if S else(12,1,2,3,4)): w['date']+=1; continue
    e,hs,sl,asp=num(p['el']),num(p['hs']),num(p.get('sl')),AS.get(p.get('as'))
    if e is None or hs is None or not 40<=hs<=400 or not 50<e<4500: w['fields']+=1; continue
    L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    if len(L)<4: w['layers']+=1; continue
    cov=sum(l['h'] for l in L)/hs; bot=max(l['d']+l['h'] for l in L)
    if min(l['d'] for l in L)>5 or cov<.4 or sum(l['h'] for l in L)<.85*bot: w['cover']+=1; continue
    if sl is not None and sl>50: w['steep']+=1; continue
    cell=f'{math.floor(la*4)},{math.floor(lo*2)}'; flat=sl is None or sl<5 or asp is None
    O.append(dict(id=p['id'],t=p['t'],y=y,m=m,S=S,lat=la,lon=lo,el=e,asp=asp if not flat else 0,sl=sl if not flat else 0.,flat=flat,hs=hs,bot=min(bot,hs),cell=cell,reg=reg(la,lo,p['c']),c=p['c'],X=p['X'],L=L,dev=zlib.crc32(cell.encode())%10<4,was='choose' if p['id'] in old else 'final1' if p['id'] in f1 else 'fresh'))
print(w,len(O)); json.dump(O,open('/tmp/w/fresh0.json','w'))
for g in C.Counter(p['reg'] for p in O):
    q=[p for p in O if p['reg']==g]; print(g.ljust(12),len(q),C.Counter((p['was'],'choose sq' if p['dev'] else 'final sq') for p in q))
