import json,re,urllib.request,time,sys,random
from concurrent.futures import ThreadPoolExecutor
def g(u,enc='utf8'):
    for k in range(3):
        try: return urllib.request.urlopen(u,timeout=60).read().decode(enc)
        except Exception as e: time.sleep(1+k)
    return ''
DS=['2021-02-01','2021-03-01','2022-02-01','2022-03-01']
if sys.argv[1]=='ne':
    P=[]
    boxes=[(a,b) for a in(41.9,43,44.1,45.2) for b in(-75.5,-73.5,-71.5,-69.5)]
    def f(c):
        o={}
        a,b=c
        for d in DS:
            for s in json.loads(g(f"https://data.rcc-acis.org/MultiStnData?bbox={b},{a},{b+2},{a+1.1}&date={d}&elems=snwd&meta=name,elev,ll,sids") or '{"data":[]}')['data']:
                v=s['data'][0]; v=v[0] if isinstance(v,list) else v
                try: x=0. if v=='T' else float(v)*2.54
                except ValueError: continue
                if 'elev' in s['meta']: o.setdefault(s['meta']['sids'][0],dict(id=s['meta']['sids'][0].replace(' ','_'),lat=s['meta']['ll'][1],lon=s['meta']['ll'][0],el=s['meta']['elev']*.3048,obs={}))['obs'][d]=x
        return list(o.values())
    with ThreadPoolExecutor(4) as p: P=sum(p.map(f,boxes),[])
    P=[p for p in P if len(p['obs'])>=3]; random.seed(2); P=random.sample(P,min(260,len(P)))
elif sys.argv[1]=='jp':
    A=json.load(open('src/jmas.b')); dep={(round(v['lat'][0]+v['lat'][1]/60,2),round(v['lon'][0]+v['lon'][1]/60,2)) for v in A.values() if v['elems'][5:6]!='0'}
    P=[]
    def pref(n):
        h=g(f'https://www.data.jma.go.jp/stats/etrn/select/prefecture.php?prec_no={n}'); o={}
        for m in re.finditer(r"viewPoint\(([^)]*)\)",h):
            a=[x.strip("' ") for x in m[1].split(',')]
            try: la=float(a[4])+float(a[5])/60;lo=float(a[6])+float(a[7])/60
            except Exception: continue
            if (round(la,2),round(lo,2)) in dep and a[1]: o[a[1]]=dict(id=f'{n}_{a[1]}',t=a[0],n=n,b=a[1],lat=la,lon=lo,el=float(a[8]))
        return list(o.values())
    N=[31,32,33,34,35,36,54,55,56,57,48,42,20,21,24,12,17,16,22,53,61,68,69]
    with ThreadPoolExecutor(5) as p: P=sum(p.map(pref,N),[])
    print('stations with depth',len(P)); random.seed(2); P=random.sample(P,min(150,len(P)))
    def day(p):
        p['obs']={}
        for d in DS:
            y,m,_=d.split('-'); h=g(f"https://www.data.jma.go.jp/stats/etrn/view/daily_{p['t']}1.php?prec_no={p['n']}&block_no={p['b']}&year={y}&month={int(m)}&day=&view=")
            if '最深積雪' not in h and '最深' not in h: continue
            r=[re.findall(r'<td[^>]*>(.*?)</td>',x,re.S) for x in re.findall(r'<tr[^>]*>(.*?)</tr>',h,re.S)]; r=[[re.sub('<[^>]*>','',c).strip() for c in x] for x in r]; r=[x for x in r if x and x[0]=='1']
            p.setdefault('row',r[:1])
            if r:
                v=r[0][18 if p['t']=='s' else -1]; v=re.sub(r'[ )\]]','',v)
                if p['t']!='s' and len(r[0])<17: continue
                if v in('--',): p['obs'][d]=0.
                elif re.fullmatch(r'\d+',v): p['obs'][d]=float(v)
    with ThreadPoolExecutor(6) as p: list(p.map(day,P))
    print([ (p['id'],p['t'],len(p.get('row',[[]])[0]) if p.get('row') else 0,p['obs']) for p in P[:6]]); print(P[0].get('row'))
    P=[p for p in P if len(p['obs'])>=3]
json.dump(P,open(f'dep/{sys.argv[1]}.json','w')); print(sys.argv[1],len(P))
