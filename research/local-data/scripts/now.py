# this winter so far: preliminary PRISM against late-December hand surveys and SNOTEL
import json,urllib.request,urllib.parse,random,time
from concurrent.futures import ThreadPoolExecutor
A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'
S={s['stationTriplet']:s for s in json.load(open('src/awdball.b'))}
def aw(ids,el,dur,a,b,n=60):
    def g(c):
        for k in range(3):
            try: return json.load(urllib.request.urlopen(A+urllib.parse.urlencode(dict(stationTriplets=','.join(c),elements=el,duration=dur,beginDate=a,endDate=b)),timeout=60))
            except Exception as e: time.sleep(2)
        print('fail'); return []
    with ThreadPoolExecutor(6) as p: return sum(p.map(g,[ids[i:i+n] for i in range(0,len(ids),n)]),[])
low=lambda s:s['stateCode'] in('CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM')
C=aw([k for k,s in S.items() if s['networkCode']=='SNOW' and low(s)],'WTEQ,SNWD','SEMIMONTHLY','2026-12-01','2026-12-31')
c={}
for r in C:
    for e in r['data']:
        for v in e['values']:
            if v.get('value') is not None and (v.get('collectionDate') or '')>='2026-12-10': c.setdefault(r['stationTriplet'],{}).setdefault(v['collectionDate'][:10],{})[e['stationElement']['elementCode']]=v['value']
random.seed(3); T=random.sample([k for k,s in S.items() if s['networkCode']=='SNTL' and low(s)],240)
if '637:ID:SNTL' not in T: T.append('637:ID:SNTL')
D=aw(T,'PREC,WTEQ,SNWD,TAVG','DAILY','2026-10-01','2026-12-27',40)
def pr(k):
    s=S[k]
    try: return k,json.load(urllib.request.urlopen(f"https://data.rcc-acis.org/GridData?loc={s['longitude']},{s['latitude']}&grid=21&sdate=2026-10-02&edate=2026-12-27&elems=pcpn&meta=elev&output=json",timeout=40))
    except Exception as e: return k,None
with ThreadPoolExecutor(5) as p: G=dict(p.map(pr,list(c)+T))
json.dump(dict(c=c,D=D,G=G),open('now.json','w')); print('hand surveys',len(c),sum(map(len,c.values())),'snotel',len(D),'prism',sum(v is not None for v in G.values()))
