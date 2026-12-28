import json,os,urllib.request,numpy as np,collections,math
P=[p for p in json.load(open('/tmp/w/crs.json')) if os.path.exists(f"/tmp/w/r8/crs/{p['id']}.json")]
T=[p['id'][1:].replace('_',':') for p in P]
V={}
for i in range(0,len(T),25):
    u='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?elements=WTEQ&duration=SEMIMONTHLY&beginDate=2018-10-01&endDate=2025-06-30&stationTriplets='+','.join(sorted(set(T[i:i+25]))).replace(':','%3A')
    for s in json.load(urllib.request.urlopen(u,timeout=60)):
        for v in s['data'][0]['values'] if s['data'] else []: V.setdefault(s['stationTriplet'],{})[(v.get('collectionDate') or '')[:10]]=v.get('value')
json.dump(V,open('/tmp/w/crsswe.json','w'))
import datetime as dt
st=lambda H:1+(min(1.35,max(1,math.exp(.066-.3*math.log(max(H,5)/100))))-1)*min(1,max(0,(H-10)/20))
d=collections.defaultdict(list)
for p,t in zip(P,T):
    x=json.load(open(f"/tmp/w/r8/crs/{p['id']}.json"));q=x['prof']['0']
    if x['stopped'] or len(q['h'])<3: continue
    D=dt.date.fromisoformat(p['t'][:10]);k=[(abs((dt.date.fromisoformat(a)-D).days),b) for a,b in V.get(t,{}).items() if a and b]
    if not k or min(k)[0]>1: continue
    h=np.array(q['h']);w=(np.diff(np.r_[0,h])*np.array(q['rho'][:len(h)])).sum()/1000;real=min(k)[1]*2.54;H=h[-1]
    for g in(p['r'],'ALL','m%d'%p['m'],'tahoe+sierra' if p['r'] in('CA','NV') else 'rest'): d[g].append((H*st(H)/p['hs']-1,w/real-1,real/p['hs'],w/H,H/p['hs']-1))
for k,v in sorted(d.items()):
    v=np.array(v)
    if len(v)>4: print(f'{k:13s}{len(v):4d} depth bias {np.median(v[:,0]):+.2f} miss {np.median(abs(v[:,0])):.2f} | water bias {np.median(v[:,1]):+.2f} miss {np.median(abs(v[:,1])):.2f} | density real {np.median(v[:,2]):.2f} model {np.median(v[:,3]):.2f} | unstretched {np.median(v[:,4]):+.2f}')
