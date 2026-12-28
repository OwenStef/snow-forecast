import sys; sys.path.insert(0,'/tmp/w/py'); from ifs import *
print([x.split('/')[-1] for x in F.ls(B) if 'snow' in x or 'rain' in x or 'precip' in x or 'freez' in x or 'surface_temp' in x or 'wet' in x])
v=[x.split('/')[-1] for x in F.ls(B) if 'snowfall' in x][0]; print(F.ls(B+v)[:8])
sets=sys.argv[1].split(','); os.makedirs('/tmp/w/snow',exist_ok=True); J=[(s,f) for s in sets for f in sorted(os.listdir(f'/tmp/w/in/{s}')) if not os.path.exists(f'/tmp/w/snow/{f}')]; lim=int(sys.argv[2]); print(len(J)); J=J[:lim]
def go(j):
    d=json.load(open(f'/tmp/w/in/{j[0]}/{j[1]}')); r=d['raw'];p=d['pit']; a=r['t0']//3600000; s=series(v,idx(p['lat'],p['lon']),a,a+r['n']); json.dump({'swe':[None if np.isnan(x) else round(float(x),3) for x in s],'v':v},open('/tmp/w/snow/'+j[1],'w'))
t0=time.time()
with ThreadPoolExecutor(24) as e: list(e.map(go,J))
print(time.time()-t0)
