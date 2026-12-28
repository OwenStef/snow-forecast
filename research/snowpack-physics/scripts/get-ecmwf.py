# ECMWF weather for the same stations and winters, the same data the page uses, from the public Open-Meteo archive on AWS
import ifs,json,numpy as np
from concurrent.futures import ThreadPoolExecutor as P
D=json.load(open('d.json'));hs=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,ifs.B+'static/HSURF.om')
V=dict(ta='temperature_2m',td='dew_point_2m',p='precipitation',sn='snowfall_water_equivalent',sw='shortwave_radiation',cc='cloud_cover',u='wind_u_component_10m',v='wind_v_component_10m')
J=[(k,y,v) for k in D for y in(2023,2024,2025) for v in V]
def one(q):
    k,y,v=q;return ifs.series(V[v],ifs.idx(D[k]['lat'],D[k]['lon']),ifs.ep(f'{y}-10-01'),ifs.ep(f'{y+1}-06-01'))
with P(24) as ex:R=list(ex.map(one,J))
for k,s in D.items():
    ix=ifs.idx(s['lat'],s['lon']);s['wx']={str(y):{'t0':ifs.ep(f'{y}-10-01')*3600} for y in(2023,2024,2025)};s['mz']=float(hs[(slice(0,1),slice(ix,ix+1))].ravel()[0])
for (k,y,v),a in zip(J,R):D[k]['wx'][str(y)][v]=[None if x!=x else round(float(x),2) for x in a]
json.dump(D,open('e.json','w'));print({v:float(np.mean([np.isnan(a).mean() for q,a in zip(J,R) if q[2]==v])) for v in V})
