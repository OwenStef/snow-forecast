import json,urllib.request,os,time
from concurrent.futures import ThreadPoolExecutor
os.makedirs('prism',exist_ok=True); sleep=0
P=[p for p in json.load(open('P.json')) if 24<p['lat']<49.4 and p['lon']>-125]
def g(p):
    f=f"prism/{p['id'].replace(':','_')}.json"
    if os.path.exists(f): return
    u=f"https://data.rcc-acis.org/GridData?loc={p['lon']},{p['lat']}&grid=21&sdate=2020-10-01&edate=2022-03-10&elems=pcpn,avgt&meta=elev&output=json"
    for k in range(3):
        try: open(f,'w').write(urllib.request.urlopen(u,timeout=60).read().decode()); return
        except Exception as e: err=e; time.sleep(2)
    print(p['id'],err)
t=time.time()
with ThreadPoolExecutor(4) as x: list(x.map(g,P))
print(len(P),time.time()-t)
