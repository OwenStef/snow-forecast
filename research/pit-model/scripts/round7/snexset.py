# NASA SnowEx pits as a test set: one file per pit like the others, plus measured density
import glob,csv,io,re,json,math,collections,urllib.request,datetime as dt,random
from concurrent.futures import ThreadPoolExecutor
D='/tmp/w/snex/f/'; S=[s for s in json.load(open('/tmp/w/stn.json'))]; out=[];why=collections.Counter();can=collections.Counter()
rd=lambda f:open(f,encoding='utf-8-sig',errors='replace').read()
def rows(f):
    T=rd(f).split('\n'); i=[k for k,l in enumerate(T) if l.startswith('# Top')][0]; return [r for r in csv.reader(io.StringIO('\n'.join(T[i+1:]))) if len(r)>2]
def num(x):
    try:
        v=float(x); return None if v<=-999 else v
    except: return None
GS={'< 1 mm':.6,'<1mm':.6,'1-2 mm':1.5,'2-4 mm':3,'4-6 mm':5,'> 6 mm':7}
for f in sorted(glob.glob(D+'*siteDetails*')):
    h=dict(re.findall(r'^# ([^,\n]+),(.*)$',rd(f),re.M)); la,lo=num(h.get('Latitude (deg)')),num(h.get('Longitude (deg)')); hs=num(h.get('HS (cm)'));t=h['Date/Local Standard Time'][:16];can[h.get('Tree Canopy')]+=1
    if la is None or hs is None or hs<40: why['no place or under 40 cm']+=1; continue
    m=int(t[5:7]);y=int(t[:4])-(m<10)
    if m not in(12,1,2,3,4): why['month']+=1; continue
    if h.get('Tree Canopy') not in('No Trees','Sparse (5-20%)','-9999',None): why['under trees']+=1; continue
    L=[]
    for r in rows(f.replace('siteDetails','stratigraphy')):
        a,b=num(r[0]),num(r[1])
        if a is None or b is None or a<=b or r[3] in('-9999',''): continue
        L.append(dict(d=round(hs-a,1),h=a-b,g=r[3].strip().split('/')[0],hd=r[4].strip() if r[4]!='-9999' else None,hb=None,gs=GS.get(r[2].strip()),loc=False))
    g=f.replace('siteDetails','density'); R=[(num(r[0]),num(r[1]),[x for x in map(num,r[2:5]) if x]) for r in rows(g)] if glob.glob(g) else []
    L.sort(key=lambda l:l['d']); cov=sum(l['h'] for l in L)/hs
    if len(L)<4 or cov<.85: why['layers do not cover it']+=1; continue
    sl,az=num(h.get('Slope (deg)')) or 0,num(h.get('Aspect (deg)'));flat=sl<8 or az is None
    st=sorted((math.hypot((s['latitude']-la)*111.2,(s['longitude']-lo)*111.2*math.cos(math.radians(la))),s['stationTriplet']) for s in S if abs(s['latitude']-la)<.4 and abs(s['longitude']-lo)<.5); st=[list(s) for s in st if s[0]<25][:4]
    if not st: why['no station']+=1; continue
    r=h['Location'];out.append(dict(id='x'+h['PitID'],t=t,y=y,m=m,lat=la,lon=lo,site=h['PitID'].split('_')[0],place=r,r=h['PitID'][:2],asp=0 if flat else az,sl=0 if flat else sl,hs=hs,st=st,X=[],L=L,rho=[[a,b,sum(v)/len(v)] for a,b,v in R if a and b is not None and v],can=h.get('Tree Canopy')))
print(can,why,len(out))
# at most five a site and winter, spread by chance
r=random.Random(5);by=collections.defaultdict(list);[by[p['site'],p['y']].append(p) for p in out];out=[p for v in by.values() for p in (r.sample(v,5) if len(v)>5 else v)]
P=sorted({(round(p['lat'],4),round(p['lon'],4)) for p in out})
def el(q):
    for k in range(4):
        try: return q,float(json.load(urllib.request.urlopen(f'https://epqs.nationalmap.gov/v1/json?x={q[1]}&y={q[0]}&units=Meters&wkid=4326',timeout=40))['value'])
        except Exception as e: err=e
    return q,None
E=dict(ThreadPoolExecutor(6).map(el,P)); print('no height',sum(v is None for v in E.values()))
for p in out: p['el']=E[round(p['lat'],4),round(p['lon'],4)]
out=[p for p in out if p['el']]; print(len(out),len(by),collections.Counter(p['place'] for p in out),'slopes',sum(p['sl']>0 for p in out),collections.Counter(l['g'] for p in out for l in p['L'])); json.dump(out,open('/tmp/w/snx.json','w'))
