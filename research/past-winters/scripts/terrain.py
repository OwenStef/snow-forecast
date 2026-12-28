# height of the GFS grid at each station, for moving temperatures to station height: gfs_elev.npy
import requests,numpy as np
from dl import dec,LA,LO
B='https://noaa-gfs-bdp-pds.s3.amazonaws.com/gfs.20220115/00/atmos/gfs.t00z.pgrb2.0p25.f000'
x=requests.get(B+'.idx').text.splitlines(); i=next(i for i,l in enumerate(x) if ':HGT:surface' in l); a,b=int(x[i].split(':')[1]),int(x[i+1].split(':')[1])-1
v,g=dec(requests.get(B,headers={'Range':f'bytes={a}-{b}'}).content); np.save('gfs_elev.npy',v.reshape(721,1440)[np.rint((90-LA)*4).astype(int),np.rint(LO%360*4).astype(int)%1440])
