import sys,json,time,os,numpy as np
sys.path.insert(0,'py'); import ifs
from concurrent.futures import ThreadPoolExecutor
Q=json.load(open('P.json'))+json.load(open('N.json')); lim=int(sys.argv[1]) if len(sys.argv)>1 else 10**9
hs=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,ifs.B+'static/HSURF.om'); ix=sorted({ifs.idx(p['lat'],p['lon']) for p in Q}); t=time.time()
todo0=[i for i in ix if not os.path.exists(f"ifs/{i}.npz")]; todo=todo0[int(sys.argv[2])::int(sys.argv[3])] if len(sys.argv)>3 else todo0; print(len(ix),len(todo))
a,b=ifs.ep('2020-10-01'),ifs.ep('2022-03-10')
def one(i):
    x={v:ifs.series(v,i,a,b).astype('f4') for v in('temperature_2m','precipitation')}; x['elev']=float(hs[(slice(0,1),slice(i,i+1))].ravel()[0]); np.savez(f'ifs/{i}.npz',**x)
with ThreadPoolExecutor(48) as p: list(p.map(one,todo))
print(time.time()-t)
