import json,urllib.request,urllib.parse,time,os
from concurrent.futures import ThreadPoolExecutor
A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'; W={'CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM'}
S=json.load(open('src/awdball.b')); low=lambda s:s['stateCode'] in W
def aw(ids,n,**k):
    def g(c):
        for t in range(4):
            try: return json.load(urllib.request.urlopen(A+urllib.parse.urlencode(dict(stationTriplets=','.join(c),**k)),timeout=90))
            except Exception as e: time.sleep(2*t+1)
        print('fail'); return []
    with ThreadPoolExecutor(5) as p: return sum(p.map(g,[ids[i:i+n] for i in range(0,len(ids),n)]),[])
C=aw([s['stationTriplet'] for s in S if s['networkCode']=='SNOW' and low(s)],60,elements='WTEQ',duration='SEMIMONTHLY',beginDate='2023-10-01',endDate='2024-04-05',periodRef='END')
json.dump(C,open('f24/courses.json','w'))
N=[n['id'] for n in json.load(open('N.json')) if n['id'].split(':')[1] in W]
json.dump(aw(N,25,elements='PREC,WTEQ,SNWD,TAVG',duration='DAILY',beginDate='2023-10-01',endDate='2024-03-10'),open('f24/sntl.json','w')); print('obs')
Q=[p for p in json.load(open('P.json'))+json.load(open('N.json')) if p['id'].split(':')[1] in W]
def g(p):
    f=f"f24/pr/{p['id'].replace(':','_')}.json"
    for k in range(4):
        try:
            x=urllib.request.urlopen(f"https://data.rcc-acis.org/GridData?loc={p['lon']},{p['lat']}&grid=21&sdate=2023-10-02&edate=2024-03-10&elems=pcpn&meta=elev&output=json",timeout=40).read().decode()
            if x[:7]=='{"meta"': open(f,'w').write(x); return
        except Exception: time.sleep(1+2*k)
    print('fail',p['id'])
with ThreadPoolExecutor(5) as x: list(x.map(g,Q))
print('prism done')
