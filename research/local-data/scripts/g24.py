import sys,json,numpy as np,os
sys.path.insert(0,'py'); import ifs
from concurrent.futures import ThreadPoolExecutor
W={'CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM'}; Q=[p for p in json.load(open('P.json'))+json.load(open('N.json')) if p['id'].split(':')[1] in W]
ix=sorted({ifs.idx(p['lat'],p['lon']) for p in Q})[int(sys.argv[1])::4]; a,b=ifs.ep('2023-10-01'),ifs.ep('2024-03-10')
hs=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,ifs.B+'static/HSURF.om')
def one(i):
    if os.path.exists(f'f24/ifs/{i}.npz'): return
    x={v:ifs.series(v,i,a,b).astype('f4') for v in('temperature_2m','precipitation','snowfall_water_equivalent')}; x['elev']=float(hs[(slice(0,1),slice(i,i+1))].ravel()[0]); np.savez(f'f24/ifs/{i}.npz',**x)
with ThreadPoolExecutor(40) as p: list(p.map(one,ix))
print('done',sys.argv[1])
