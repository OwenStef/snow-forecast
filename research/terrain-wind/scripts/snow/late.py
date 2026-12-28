# days 4 to 7 as issued, uncapped factor at the stations and from a station within 5 km
import re
s=open('srrfs.py').read(); exec(s[:s.index("if __name__")].replace("for L in(0,1,2)","for L in(3,4,5,6)"))
if __name__=='__main__':
    with PP(3) as ex: res=list(ex.map(one,[(m,q) for m in MODELS for q in days],chunksize=8))
    from cap import *
    R=np.full((len(days),N,4,11),np.nan,'f4')
    for m,q,v in res:
        if v is not None: R[days.index(q),:,:,MODELS.index(m)]=v.T
    O=np.load('out/O12.npy'); ob=pd.read_parquet('obs/days.parquet'); ob=ob[ob.start>='2026-09-26']; O=np.full((len(days)+7,N),np.nan); j=(ob.start.dt.floor('D')-pd.Timestamp('2026-09-26')).dt.days.values; k=(j<len(O))&(j>=0); O[j[k],ob.i.values[k]]=ob.water.values[k]
    print('LATE')
    for q,L in enumerate((3,4,5,6)):
        y=O[L:L+len(days)]; X=R[:,:,q]; r,i=np.where(np.isfinite(y)&(np.isfinite(X).sum(-1)>=5)); x=mix(X[r,i],W2 if L==3 else EQ)
        for nm,f in(('own',F),('within 5 km',T)): rep(f'{nm}, fall day {L+1}',y[r,i],x,i,r,f,same)
