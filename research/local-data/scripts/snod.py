# samples SNODAS (unmasked, 1 km) at places on dates: python snod.py jobs.json out.json shard n ; jobs {date:[[id,lat,lon],...]}
import sys,json,tarfile,gzip,io,subprocess,numpy as np,os
from concurrent.futures import ThreadPoolExecutor
J=json.load(open(sys.argv[1])); os.makedirs(sys.argv[2],exist_ok=True); MO='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
def one(d):
    f=f'{sys.argv[2]}/{d}.json'
    if os.path.exists(f): return
    y,m,_=d.split('-'); u=f"https://noaadata.apps.nsidc.org/NOAA/G02158/unmasked/{y}/{m}_{MO[int(m)-1]}/SNODAS_unmasked_{d.replace('-','')}.tar"
    b=subprocess.run(['curl','-sSf','-m','100','--retry','2',u],capture_output=True).stdout
    if len(b)<1e6: print('miss',d,len(b)); return
    t=tarfile.open(fileobj=io.BytesIO(b)); out={p[0]:{} for p in J[d]}
    for n in t.getnames():
        k='swe' if 'v11034' in n else 'hs' if 'v11036' in n else None
        if k and n.endswith('.dat.gz'):
            a=np.frombuffer(gzip.decompress(t.extractfile(n).read()),'>i2'); assert a.size==8192*4096,a.size
            for i,la,lo in J[d]:
                r=int((58.232916666-la)*120); c=int((lo+130.517083333)*120)
                if 0<=r<4096 and 0<=c<8192: out[i][k]=int(a[r*8192+c])
    json.dump(out,open(f,'w'))
D=sorted(J,key=lambda d:-len(J[d]))[int(sys.argv[3])::int(sys.argv[4])]
with ThreadPoolExecutor(3) as e: list(e.map(one,D))
print(len(D),'done')
