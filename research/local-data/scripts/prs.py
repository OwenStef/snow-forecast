import json,urllib.request,os,time,sys
from concurrent.futures import ThreadPoolExecutor
os.makedirs('prs',exist_ok=True); W={'CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM'}
N=[p for p in json.load(open('N.json')) if p['id'].split(':')[1] in W]; P=[p for p in json.load(open('P.json')) if p['id'].split(':')[1] in W]
def post(q,f):
    if os.path.exists(f): return
    for k in range(4):
        try:
            x=urllib.request.urlopen(urllib.request.Request('https://data.rcc-acis.org/GridData',json.dumps(q).encode(),{'Content-Type':'application/json'}),timeout=60).read().decode()
            if x[:1]=='{' and '"error"' not in x[:60]: open(f,'w').write(x); return
        except Exception as e: time.sleep(1+2*k)
    print('fail',f)
J=[]
for p in N+P:
    n=p['id'].replace(':','_')
    for y in(2020,2021): J.append((dict(bbox=f"{p['lon']-.13:.4f},{p['lat']-.13:.4f},{p['lon']+.13:.4f},{p['lat']+.13:.4f}",grid='21',sdate=f'{y}-11-02',edate=f'{y+1}-03-01',elems=[dict(name='pcpn',smry='sum',smry_only=1)],meta='elev,ll'),f'prs/{n}.b{y}'))
for p in N: J.append((dict(loc=f"{p['lon']},{p['lat']}",grid='21',sdate='2020-10-01',edate='2022-03-10',elems='pcpn,mint,maxt',meta='elev'),f"prs/{p['id'].replace(':','_')}.d"))
t=time.time()
with ThreadPoolExecutor(6) as x: list(x.map(lambda a:post(*a),J))
print(len(J),time.time()-t)
