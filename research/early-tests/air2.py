import os,io,numpy as np,pandas as pd
from omr import _s
START=os.environ['START'];END=os.environ['END']
A=pd.read_pickle('A.pkl')
def g(i):
    o=[]
    for y in range(int(START[:4]),int(END[:4])+1):
        r=_s.get(f'https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/access/by-year/{y}/parquet/GHCNh_{i}_{y}.parquet',timeout=60)
        if r.status_code==200:
            d=pd.read_parquet(io.BytesIO(r.content)); d.columns=[c.lower() for c in d.columns]; o.append(d[['date','wind_speed']+['sky_cover_summation_%d'%k for k in (1,2,3,4)]])
    return pd.concat(o) if o else None
import re
L=['sky_cover_summation_%d'%i for i in (1,2,3,4)]
def one(k):
    d=g(A.id[k])
    if d is None: return k,None,None
    d=d[d.date.astype(str)>=START]
    if not len(d): return k,None,None
    t=pd.to_datetime(d.date,errors="coerce"); 
    x=pd.DataFrame({'t':t,'w':pd.to_numeric(d.wind_speed,errors='coerce')}); cats=set()
    c=np.full(len(d),np.nan)
    for l in L:
        s=d[l].astype(str); cats|=set(s.unique()[:15])
        n=s.str.extract(r'(CLR|SKC|NSC|FEW|SCT|BKN|OVC|VV)')[0].map(dict(CLR=0,SKC=0,NSC=0,FEW=19,SCT=44,BKN=75,OVC=100,VV=100)).values.astype(float)
        c=np.fmax(c,n)
    x['c']=c; x['h']=x.t.dt.round('h'); x['dd']=(x.t-x.h).abs()
    x=x[x.h>=START]; x=x.sort_values('dd')
    return k,x.groupby('h')[['w','c']].first(),cats
if __name__=='__main__':
    H=pd.date_range(START,pd.Timestamp(END)+pd.Timedelta(days=1),freq='h'); W=np.full((len(A),len(H)),np.nan);C=W.copy(); cc=set();miss=0
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as e:
        for k,x,c in e.map(one,range(len(A)),chunksize=8):
            if x is None: miss+=1; continue
            x=x.reindex(H); W[k]=x.w; C[k]=x.c; cc|=c
    np.savez('airobs.npz',W=W,C=C,t=(H.asi8//10**9 if H.unit=='ns' else H.asi8//10**{'us':6,'ms':3,'s':0}[H.unit])); ok=np.isfinite(C).mean(1); wk=np.isfinite(W).mean(1)
    print('missing',miss,'sky>50%',(ok>.5).sum(),'wind>50%',(wk>.5).sum(),list(cc)[:25],np.nanmean(C),np.nanmean(W)); print(A[ok>.5].groupby('region').size().to_dict())
