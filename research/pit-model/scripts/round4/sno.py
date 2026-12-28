import json,os,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
D='/tmp/w/sno'; os.makedirs(D,exist_ok=True)
st=sorted({s for f in('dev','test','train2','fresh','last') for p in json.load(open(f'/tmp/w/{f}.json')) for _,s in p['st']}); print(len(st))
def g(s):
    f=f"{D}/{s.replace(':','_')}.json"
    if os.path.exists(f): return
    u='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'+urllib.parse.urlencode(dict(stationTriplets=s,elements='SNWD,WTEQ,PREC,TAVG,TMAX,TMIN',duration='DAILY',beginDate='2018-10-01',endDate='2025-06-01'))
    for k in range(5):
        try: open(f,'w').write(urllib.request.urlopen(u,timeout=90).read().decode()); return
        except Exception as e: time.sleep(2*k+1); print(s,e) if k==4 else 0
with ThreadPoolExecutor(6) as ex: list(ex.map(g,st))
print(len(os.listdir(D)))
