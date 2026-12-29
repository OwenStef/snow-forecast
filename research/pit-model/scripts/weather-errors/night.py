import json,random,datetime as D,urllib.request,urllib.parse,numpy as np,concurrent.futures as F
random.seed(2);P=[p for s in('tw',) for p in json.load(open(f'/tmp/w/{s}.json')) if p['st'][0][0]<6];random.shuffle(P)
seen=set();Q=[]
for p in P:
    if p['st'][0][1] in seen: continue
    seen.add(p['st'][0][1]);Q.append(p)
    if len(Q)==60: break
E=json.load(open('/home/user/snow-forecast/public/pit/stations.json'));EL={e[0]:e[4] for e in E}
def one(p):
    d=json.load(open(f"/tmp/w/in/tw/{p['id']}.json"))['raw'];st=p['st'][0][1];t0=d['t0']/1000;tz=-8 if p['lon']<-114 else -7
    if st not in EL: return []
    a=D.datetime.fromtimestamp(t0,D.UTC).date();b=D.date.fromisoformat(p['t'][:10])
    u='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'+urllib.parse.urlencode(dict(stationTriplets=st,elements='TMAX,TMIN,TAVG',duration='DAILY',beginDate=a,endDate=b))
    try: j=json.load(urllib.request.urlopen(u,timeout=40))
    except Exception as e: return []
    S={}
    for e in (j[0]['data'] if j else []):
        for v in e['values']:
            if v.get('value') is not None: S.setdefault(v['date'][:10],{})[e['stationElement']['elementCode']]=(v['value']-32)/1.8
    by={}
    for i,x in enumerate(d['ta'][:d['n']]): by.setdefault(str(D.datetime.fromtimestamp(t0+i*3600+tz*3600,D.UTC).date()),[]).append((x,d['cc'][i],d['sw'][i]))
    out=[]
    for k,v in by.items():
        s=S.get(k)
        if len(v)<24 or not s or len(s)<3 or s['TMAX']-s['TMIN']>40 or int(k[5:7]) in(10,): continue
        x=np.array([q[0] for q in v]);dz=(EL[st]-d['elev'])/1000*5
        out.append((st,x.min()-dz-s['TMIN'],x.max()-dz-s['TMAX'],x.mean()-dz-s['TAVG'],x.max()-x.min(),s['TMAX']-s['TMIN'],np.mean([q[1] for q in v])))
    return out
with F.ThreadPoolExecutor(6) as ex: R=[r for o in ex.map(one,Q) for r in o]
ids=[r[0] for r in R];A=np.array([r[1:] for r in R]);print(len(A),'days',len(set(ids)),'stations')
for n,w in(('all',A[:,5]>=0),('clear <30%',A[:,5]<30),('cloudy >80%',A[:,5]>80)):
    B=A[w];sm=[np.mean([a[0] for i,a in zip(ids,A) if i==s]) for s in set(ids)]
    print(f"{n:12s} n{len(B)} low {np.median(B[:,0]):+.1f} high {np.median(B[:,1]):+.1f} mean {np.median(B[:,2]):+.1f} | daily range model {np.median(B[:,3]):.1f} station {np.median(B[:,4]):.1f} | after moving the mean: low {np.median(B[:,0]-B[:,2]):+.1f} high {np.median(B[:,1]-B[:,2]):+.1f}")
print('station means of the low error, 10/50/90%',np.percentile(sm,[10,50,90]).round(1))
