# which measured day fits which forecast day: ECMWF day 1 and 2 against observations moved by -1, 0 and 1 day
from lib import *
import lib
M=np.load('out/M.npy',mmap_mode='r'); O=obs(); r=np.where(np.isfinite(M[:,0,1,0]).any(1))[0]
for net in SHIFT:
    m=NET==net; b=SHIFT[net]
    for k in(-1,0,1):
        lib.SHIFT[net]=b+k; c=[]
        for L in(1,2):
            y=pair(O[1],O[0],L)[r][:,m]; f=np.asarray(M[r,L-1,1,0])[:,m]; ok=np.isfinite(y)&np.isfinite(f); c.append(round(np.corrcoef(y[ok],f[ok])[0,1],3))
        print(net,'shift',b+k,'correlation day 1, 2:',c,ok.sum())
    lib.SHIFT[net]=b
