import numpy as np,pandas as pd,numba as nb,sys
W1=np.array([2.5,1.7,1.7,1,1,.8,.7,.7,.6,.4,.1],'f8')   # same order as prep.M
@nb.njit(parallel=True,fastmath=False)
def wb(t,rh,elev):
    o=np.full(t.shape,np.nan,np.float32); n=t.shape[1]
    for i in nb.prange(t.shape[0]):
        p=1013.25*(1-2.25577e-5*elev[i])**5.25588
        for j in range(n):
            a=t[i,j]; r=rh[i,j]
            if not(np.isfinite(a) and np.isfinite(r)): continue
            e=6.112*np.exp(17.67*a/(a+243.5))*min(100,max(1,r))/100; lo=a-30.; hi=a+0.
            for k in range(18):
                m=(lo+hi)/2
                if 6.112*np.exp(17.67*m/(m+243.5))-0.000665*(1+0.00115*m)*p*(a-m)>e: hi=m
                else: lo=m
            o[i,j]=(lo+hi)/2
    return o
share=lambda t,c,w:np.clip((c+w/2-t)/w,0,1)            # c = half and half, w = width; today c=1.5 w=2, proposal c=1 w=2
def load(kind):
    d=pd.read_parquet(f'fc/{kind}.parquet'); z=[np.load(f'fc/{kind}_{k}.npz') for k in range(11)]
    return d,*[np.stack([x[v] for x in z],-1) for v in 'TRP']
def wavg(v,w,ax=-1):
    w=np.where(np.isfinite(v),w,0); return np.nansum(np.where(np.isfinite(v),v,0)*w,ax)/np.maximum(w.sum(ax),1e-9)
winter=lambda t:(t+pd.DateOffset(months=6)).dt.year
def pct_boot(day,a,b,n=2000,seed=0):     # day-block bootstrap of mean(a)-mean(b)
    c,_=pd.factorize(day); s=np.bincount(c,a.astype(float)-b.astype(float)); k=np.bincount(c); r=np.random.default_rng(seed); i=r.integers(0,len(k),(n,len(k))); x=s[i].sum(1)/k[i].sum(1); return np.percentile(x,[2.5,97.5])
