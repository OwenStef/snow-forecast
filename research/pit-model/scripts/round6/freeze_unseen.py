exec(open('/tmp/w/py/unseen.py').read().split("w=collections")[0]); import math,zlib
U=[r for r in csv.DictReader(open('/mnt/project-files/pit-model/training/pits-we-have.csv'))]+[dict(time=p['t'],lat=p['lat'],lon=p['lon'],id=p['id']) for p in json.load(open('pool.json'))]
day=collections.defaultdict(list)
for r in U: day[r['time'][:10]].append((float(r['lat']),float(r['lon'])))
S=[s for s in json.load(open('/tmp/w/stn.json'))]; near=lambda a,b,c,d:math.hypot((a-c)*111.2,(b-d)*111.2*math.cos(math.radians(a)))
el2=json.load(open('/mnt/project-files/local-data/elsewhere/locked-round2.json')); lk=set(map(str,el2.get('pits',el2) if isinstance(el2,dict) else el2)); print('round2 locked',len(lk),list(lk)[:3])
out=[];why=collections.Counter()
for p in json.load(open('pits.json')):
    if p['c']!='US' or not p['t'] or not p.get('pos') or p['id'] in used or p['r'] not in('CO','UT','WY','MT','ID','WA','OR','CA','NV','NM','AZ'): continue
    y=int(p['t'][:4])-(p['t'][5:7]<'09'); m=int(p['t'][5:7])
    if y<2017 or m not in(11,12,1,2,3,4): continue
    el,hs,sl,asp=num(p['el']),num(p['hs']),num(p.get('sl')),AS.get(p.get('as'))
    if el is None or hs is None or asp is None or not 40<=hs<=450: continue
    L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    q=dict(id=p['id'],t=p['t'],y=y,m=m,el=el,asp=asp,sl=sl if sl and 10<=sl<=50 else 30,hs=hs,r=p['r'],X=p['X'],L=L)
    if len(L)<3 or not conc(q): continue
    la,lo=map(float,p['pos'].split())
    if not(31<la<49.1 and -125<lo<-102): why['wrong place']+=1; continue
    if not 1000<el<4300: why['elevation']+=1; continue
    if any(near(la,lo,a,b)<1 for a,b in day[p['t'][:10]]): why['repeat of a used pit']+=1; continue
    day[p['t'][:10]].append((la,lo)); n=sorted((near(la,lo,s['latitude'],s['longitude']),s['stationTriplet']) for s in S if abs(s['latitude']-la)<.8 and abs(s['longitude']-lo)<1)[:4]
    q.update(lat=la,lon=lo,st=[[a,b] for a,b in n]); out.append(q); why['ok '+p['r']]+=1; why['south']+=asp in(135,180,225); why['in round2']+=p['id'] in lk
print(why,len(out)); d=[p['st'][0][0] for p in out if p['st']]; print('km to station',np.percentile(d,[10,50,90]) if d else '')
json.dump(out,open('/tmp/w/unseen.json','w'))
