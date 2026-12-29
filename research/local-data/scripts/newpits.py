import json,math,random,zlib,sys,collections as C
from dem import el; from concurrent.futures import ThreadPoolExecutor
src,out,seed=sys.argv[1],sys.argv[2],int(sys.argv[3]); want=dict(x.split('=') for x in sys.argv[4].split(',')); P=json.load(open(f'/mnt/project-files/new-pits/{src}.json')); w=C.Counter(); O=[]
def region(p):
    a,o=p['lat'],p['lon']
    if 43.5<a<48.6 and 5<o<17: return 'Alps'
    if 48.6<=a<50 and 18<o<25: return 'Tatras'
    if 42<a<43.4 and -2<o<3.3: return 'Pyrenees'
    if 58<a<71.5 and 4.5<o<31.5: return 'Scandinavia'
for p in P:
    r=region(p); m=int(p['t'][5:7]); Y=int(p['t'][:4]); y=Y-(m<9)
    if r is None or r not in want: w['place']+=1; continue
    if not 2017<=y<=2025 or m not in(12,1,2,3,4): w['date']+=1; continue
    hs=p.get('hs')
    if not hs or not 40<=hs<=400: w['depth']+=1; continue
    if p.get('sl') is not None and p['sl']>50: w['steep']+=1; continue
    L=[l for l in p['L'] if l.get('h') and l.get('d') is not None and l.get('g')]
    if len(L)<4 or min(l['d'] for l in L)>5 or sum(l['h'] for l in L)<.6*hs: w['layers']+=1; continue
    cell=f"{math.floor(p['lat']*4)},{math.floor(p['lon']*2)}"; flat=p.get('sl') is None or p['sl']<5 or p.get('asp') is None
    O.append(dict(id=p['id'],t=p['t'],y=y,m=m,S=False,lat=p['lat'],lon=p['lon'],el=p['el'],asp=0 if flat else p['asp'],sl=0. if flat else p['sl'],flat=flat,hs=hs,bot=min(hs,max(l['d']+l['h'] for l in L)),cell=cell,reg=r,c=p['c'],X=p.get('X') or [],L=L,src=p['id'].split('-')[0]))
print(w,C.Counter(p['reg'] for p in O),C.Counter(p['src'] for p in O),C.Counter(len(p['X'])>0 for p in O)); random.seed(seed); random.shuffle(O); n=C.Counter(); k=C.Counter(); Q=[]
for p in O: # at most 2 a square and month, so no valley rules
    q=(p['cell'],p['y'],p['m'])
    if n[p['reg']]>=int(want[p['reg']])*1.25 or k[q]>=2: continue
    k[q]+=1; n[p['reg']]+=1; Q.append(p)
with ThreadPoolExecutor(24) as x: E=list(x.map(lambda p:el(p['lat'],p['lon']),Q))
F=[p for p,e in zip(Q,E) if e is not None and abs(e-p['el'])<=200]; n=C.Counter(); G=[]
for p in F:
    if n[p['reg']]<int(want[p['reg']]): n[p['reg']]+=1; G.append(p)
print('picked',len(Q),'height fits',len(F),n,'squares',len({p['cell'] for p in G})); json.dump(G,open(f'/tmp/w/{out}.json','w'))
