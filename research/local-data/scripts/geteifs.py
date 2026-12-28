import sys,json,os,numpy as np,time
sys.path.insert(0,'/tmp/w/py'); import ifs
from concurrent.futures import ThreadPoolExecutor
P=json.load(open(f'/tmp/w/{sys.argv[1]}.json')); os.makedirs('/tmp/w/eifs',exist_ok=True)
V=ifs.V+['snowfall_water_equivalent']; hs=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,ifs.B+'static/HSURF.om')
K=sorted({(ifs.idx(p['lat'],p['lon']),p['y'],p['S']) for p in P}); K=[k for k in K if not os.path.exists(f'/tmp/w/eifs/{k[0]}_{k[1]}.npz')][int(sys.argv[2])::int(sys.argv[3])]; t=time.time()
def one(k):
    i,y,S=k; a,b=(ifs.ep(f'{y}-04-01'),ifs.ep(f'{y}-11-01')) if S else (ifs.ep(f'{y}-10-01'),ifs.ep(f'{y+1}-05-01'))
    x={v:ifs.series(v,i,a,b) for v in V}; x['elev']=float(hs[(slice(0,1),slice(i,i+1))].ravel()[0]); x['t0']=a; np.savez(f'/tmp/w/eifs/{i}_{y}.npz',**x)
with ThreadPoolExecutor(32) as ex: list(ex.map(one,K[:int(sys.argv[4]) if len(sys.argv)>4 else None]))
print(len(K),time.time()-t)
