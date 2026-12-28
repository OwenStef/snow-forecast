# which day does a SNOTEL daily rise belong to? against the weather model's local days, tuning pits only
import json,glob,numpy as np,datetime as dt
X={k:[] for k in(-1,0,1)}; W={k:[] for k in(-1,0,1)}; by={}
seen=set()
for s in('dev','train2'):
    for f in sorted(glob.glob(f'/tmp/w/in/{s}/*.json')):
        d=json.load(open(f)); st=d['stations'][0]; key=(st['id'],d['pit']['y'])
        if key in seen or st['km']>12: continue
        seen.add(key); r=d['raw']; tz=-8 if d['pit']['lon']<-114 else -7; p={}
        for i,x in enumerate(r['p']):
            k=(dt.datetime(1970,1,1)+dt.timedelta(milliseconds=r['t0'],hours=i+tz)).date(); p.setdefault(k,[]).append(x)
        D={dt.date.fromisoformat(k):v for k,v in st['days'].items()}; one=dt.timedelta(1)
        for c,O in(('fall',X),('water',W)):
            a=[];b={k:[] for k in O}
            for k,v in p.items():
                if len(v)<24 or k.month not in(11,12,1,2,3): continue
                z={}
                for L in O: # L=0: rise from this day's value to the next day's; -1: rise that ends with this day's value
                    u,w=D.get(k+one*L,{}).get(c),D.get(k+one*(L+1),{}).get(c); z[L]=None if u is None or w is None else max(0,min(6,w-u))
                if None in z.values(): continue
                a.append(sum(v)); [b[L].append(z[L]) for L in z]
            if len(a)>60 and np.std(a)>0:
                for L in O:
                    if np.std(b[L])>0: O[L].append(np.corrcoef(np.sqrt(a),np.sqrt(b[L]))[0,1]); by.setdefault((c,key[1],L),[]).append(O[L][-1])
print(len(seen)); 
for n,O in(('precipitation',X),('snow water',W)): print(n,{L:round(float(np.mean(v)),3) for L,v in O.items()},'best at',{L:int(sum(O[L][i]==max(O[k][i] for k in O) for i in range(len(O[L])))) for L in O} if len({len(v) for v in O.values()})==1 else '')
for k in sorted(by): print(k,round(float(np.mean(by[k])),3))
