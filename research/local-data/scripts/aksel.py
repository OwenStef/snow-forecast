import json,math,zlib,collections as C; exec(open('/tmp/w/sel.py').read().split("out=[]")[0])
from dem import el as dem; from concurrent.futures import ThreadPoolExecutor
ST=json.load(open('/tmp/w/b4/public/pit/stations.json')); fin={p['id'] for p in json.load(open('efin.json'))}; fcell={p['cell'] for p in json.load(open('efin.json'))}
O=[];w=C.Counter()
for p in P:
    if p['id'] in LK or not p['t'] or not p.get('pos'): continue
    la,lo=map(float,p['pos'].split())
    if la<0 or reg(la,lo,p['c'])!='Alaska': continue
    m=int(p['t'][5:7]);y=int(p['t'][:4])-(m<9); e,h=num(p['el']),num(p['hs'])
    if not 2017<=y<=2024 or m not in(12,1,2,3,4): w['date']+=1; continue
    if e is None or h is None or not 40<=h<=500: w['depth']+=1; continue
    cell=f'{math.floor(la*4)},{math.floor(lo*2)}'; near=min(math.hypot((s[2]-la)*111.2,(s[3]-lo)*111.2*math.cos(math.radians(la))) for s in ST)
    O.append(dict(id=p['id'],t=p['t'],y=y,m=m,S=False,lat=la,lon=lo,el=e,asp=AS.get(p.get('as')) or 0,sl=num(p.get('sl')) if p.get('as') and num(p.get('sl')) is not None else 0.,hs=h,cell=cell,reg='Alaska',near=near,dev=zlib.crc32(cell.encode())%10<4,used=p['id'] in fin,L=[],X=[]))
with ThreadPoolExecutor(16) as x: E=list(x.map(lambda p:dem(p['lat'],p['lon']),O))
O=[p for p,e in zip(O,E) if e is not None and abs(e-p['el'])<=200]; print(w,len(O),'near station',sum(p['near']<25 for p in O))
print('dev & near',sum(p['near']<25 and p['dev'] for p in O),'kept-aside squares, near, not in the kept-aside pits',sum(p['near']<25 and not p['dev'] and not p['used'] for p in O))
print(C.Counter((round(p['lat'],1),round(p['lon'],1),p['dev']) for p in O if p['near']<25).most_common(20))
json.dump(O,open('ak0.json','w'))
