import ifs,numpy as np
A=np.load('sr.npy');P=[(40.125,-105.237),(48.308,-105.102),(36.624,-116.019)]
a=ifs.ep('2024-12-01');b=ifs.ep('2025-06-01')
np.savez('ec.npz',**{f'{v}_{k}':ifs.series(v,ifs.idx(*p),a,b) for k,p in enumerate(P) for v in('cloud_cover','temperature_2m','dew_point_2m')})
