import json,urllib.request,os,time
from concurrent.futures import ThreadPoolExecutor
def g(p):
    f=f"prism/ne_{p['id']}.json"
    if os.path.exists(f): return
    for k in range(3):
        try: open(f,'w').write(urllib.request.urlopen(f"https://data.rcc-acis.org/GridData?loc={p['lon']},{p['lat']}&grid=21&sdate=2020-10-01&edate=2022-03-02&elems=pcpn&meta=elev&output=json",timeout=40).read().decode()); return
        except Exception: time.sleep(1)
with ThreadPoolExecutor(5) as x: list(x.map(g,json.load(open('dep/ne.json'))))
