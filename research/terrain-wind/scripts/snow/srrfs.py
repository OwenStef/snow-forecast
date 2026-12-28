# third question, water: as-issued 00 UTC runs at western SNOTEL, days 1-3
from build import *; from lib import W1,W2,mix,boot
import pandas as pd,numpy as np
from concurrent.futures import ProcessPoolExecutor as PP
MM=MODELS+['ncep_rrfs_conus']; days=[f'{d:%Y%m%d}' for d in pd.date_range('2026-09-26','2026-12-25')]
def one(a):
    m,dd=a; _,_,r=A((m,dd))
    if r is None: return m,dd,None
    c=np.nancumsum(r[0],1); f=np.isfinite(r[0]).cumsum(1); c=np.c_[np.zeros(N),c]; f=np.c_[np.zeros(N),f]; o=[]
    for L in(0,1,2): a0=8+24*L; v=c[:,a0+24]-c[:,a0]; o.append(np.where(f[:,a0+24]-f[:,a0]==24,v,np.nan))   # station day starts 08 UTC
    return m,dd,np.stack(o)
if __name__=='__main__':
    with PP(3) as ex: res=list(ex.map(one,[(m,q) for m in MM for q in days],chunksize=8))
    R=np.full((len(days),N,3,12),np.nan,'f4')
    for m,q,v in res:
        if v is not None: R[days.index(q),:,:,MM.index(m)]=v.T
    np.save('out/R12.npy',R); ob=pd.read_parquet('obs/days.parquet'); ob=ob[ob.start>='2026-09-26']; O=np.full((len(days)+3,N),np.nan)
    j=(ob.start.dt.floor('D')-pd.Timestamp('2026-09-26')).dt.days.values; k=(j<len(days)+3)&(j>=0); O[j[k],ob.i.values[k]]=ob.water.values[k]; np.save('out/O12.npy',O)
    print({m:float(np.isfinite(R[...,i]).mean().round(2)) for i,m in enumerate(MM)})
