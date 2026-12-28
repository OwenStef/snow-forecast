# Clean, drop repeats, split into learning and locked files by whole map squares.
import json,csv,zlib,math,datetime as dt,sys
from collections import Counter,defaultdict
OUT=sys.argv[1]
SP=defaultdict(list)
for r in csv.DictReader(open('/mnt/project-files/pit-model/training/snowpilot-all.csv')):
    try:la,lo=map(float,r['position'].split());SP[r['time'][:10]].append((la,lo))
    except ValueError:pass
km=lambda a,b,c,d:math.hypot((a-c)*111.2,(b-d)*111.2*math.cos(math.radians(a)))
def near_sp(p):
    d=dt.date.fromisoformat(p['t'][:10])
    return any(km(p['lat'],p['lon'],la,lo)<=1 for la,lo in SP.get(str(d),()))
HARD={'F-4F':'F+','4F-1F':'4F+','1F-P':'1F+','P-K':'P+','K-I':'K+','-':None,'':None}
hard=lambda h:None if h is None else HARD.get(h.strip(),h.strip())
def fail(p,x):
    try:d=float(x['depthTop'])
    except (TypeError,ValueError):return None
    return d if 0<d<p['hs'] else None
keep=[];why=Counter();seen=set()
for nm in ('lawis','regobs'):
    for p in json.load(open(f'/tmp/pits/{nm}.json')):
        w=None;L=p['L'];p['full']=bool(p['hs'])
        for l in L:
            l['hd']=hard(l['hd']);l['g']=None if l['g'] in(None,' - ','-') else l['g']
        if nm=='regobs' and not p['hs']:p['hs']=p['prof']  # depth dug only, moved to its own file below
        if len(L)<4:w='under 4 layers'
        elif p['lat'] is None or p['lon'] is None or abs(p['lat'])<1:w='no position'
        elif not p['hs'] or not 20<=p['hs']<=800:w='no or odd total depth'
        elif p['el'] is None:w='no height'
        elif not('2017-01'<=p['t'][:7]):w='before 2017'
        elif any(l['d'] is None or not l['h'] or l['h']<0 or not l['g'] for l in L):w='layer missing depth, thickness or grain'
        else:
            L.sort(key=lambda l:l['d'])
            if any(abs(a['d']+a['h']-b['d'])>1 for a,b in zip(L,L[1:])):w='layers overlap or leave gaps'
            elif L[-1]['d']+L[-1]['h']>p['hs']+2:w='layers deeper than the snow'
            else:
                k=(p['t'][:10],round(p['lat'],3),round(p['lon'],3),tuple((l['d'],l['g']) for l in L))
                if k in seen:w='repeat inside the source'
                elif near_sp(p):w='also in SnowPilot (1 km, same day)'
                else:seen.add(k)
        if w:why[nm,w]+=1;continue
        t=[(fail(p,x),x) for x in p['X']];ds=sorted({d for d,_ in t if d})
        p['fail_depths']=ds
        p['dug']=round((L[-1]['d']+L[-1]['h'])/p['hs'],2)
        q=zlib.crc32(f"{math.floor(p['lat']*4)},{math.floor(p['lon']*2)}".encode())%10
        p['use']='learn' if q<4 else 'locked'
        keep.append(p)
for p in keep:
    if not p['full']:p['hs']=None;p['dug']=None
for u in('learn','locked'):
    json.dump([p for p in keep if p['use']==u and p['full']],open(f'{OUT}/new-pits-{u}.json','w'),separators=(',',':'),ensure_ascii=False)
json.dump([p for p in keep if not p['full'] and p['use']=='learn'],open(f'{OUT}/new-pits-learn-no-total-depth.json','w'),separators=(',',':'),ensure_ascii=False)
with open(f'{OUT}/new-pits-list.csv','w') as f:
    w=csv.writer(f);w.writerow('id time lat lon elevation_m aspect slope country region layers depth_cm share_dug has_test_depth marked_layer use link'.split())
    for p in keep:w.writerow([p['id'],p['t'],p['lat'],p['lon'],p['el'],p['asp'],p['sl'],p['c'],p['r'],len(p['L']),p['hs'],p['dug'],bool(p['fail_depths']),any(l['loc'] for l in p['L']),p['use'],p['src'] if 'regobs' in p['id'] else ''])
print('kept',len(keep),'without total depth',sum(not p['full'] for p in keep));[print(k,v) for k,v in why.most_common()]
for u in('learn','locked'):
    P=[p for p in keep if p['use']==u and p['full']]
    strict=[p for p in P if p['asp'] is not None and p['sl'] and 15<=p['sl']<=45 and p['dug']>=.85 and len(p['L'])>=5 and 40<=p['hs']<=400]
    print(u,len(P),Counter(p['c'] for p in P).most_common(12),'test depth',sum(bool(p['fail_depths']) for p in P),'marked',sum(any(l['loc'] for l in p['L']) for p in P),'sunny(120-250)',sum(1 for p in P if p['asp'] is not None and 120<=p['asp']<=250 and (p['sl'] or 0)>=15),'strict',len(strict))
