import numpy as np,pandas as pd
from dl import RUNS,N,p
W3=np.array([.5,.7,2]); EQ=np.ones(3); RT=pd.to_datetime(RUNS); WIN=np.array([0 if d<pd.Timestamp('2021-07-01') else 1 if d<pd.Timestamp('2022-07-01') else 2 for d in RT]); NAME=['2020-21','2021-22','2022-23']; TUNE=1; CHECK=(0,2)
NET=p.net.values; ELEV=p.elev.values; LAT=p.lat.values; AK=np.array([':AK:' in i for i in p.id])
REG=p.region.fillna('').values; WEST=(NET=='SNTL')&~AK; OBSW=(NET=='GHCN')&np.array([i[:3] in('US1','USC') for i in p.id]) # people who measure in the morning
ix={k:i for i,k in enumerate(p.id)}
def obs(shift=None): # per network: water (mm), snow water gained (mm), new snow (in), by valid date x station
    D=pd.date_range('2020-10-25','2023-05-20'); dx={d:i for i,d in enumerate(D)}; w,s,n=[np.full((len(D),N),np.nan,'f4') for _ in range(3)]
    def put(a,df,col,k=1):
        i=df.date.map(dx).values; j=df.id.map(ix).values; o=pd.notna(i)&pd.notna(j)&df[col].notna().values; a[i[o].astype(int),j[o].astype(int)]=df[col].values[o]*k
    a=pd.read_parquet('obs/snotel.parquet').sort_values(['id','date']); b=a.groupby('id').shift(1); ok=(a.date-b.date)==pd.Timedelta(days=1)
    a['w']=(a.PREC-b.PREC).where(ok); a['s']=(a.WTEQ-b.WTEQ).where(ok); a.loc[~a.w.between(0,10),'w']=np.nan; a.loc[~a.s.between(-15,10),'s']=np.nan; a['s']=a.s.clip(lower=0); a.loc[(a.s>1)&(a.s>3*a.w+.5),'s']=np.nan; put(w,a,'w',25.4); put(s,a,'s',25.4)
    a=pd.read_parquet('obs/bc.parquet').sort_values(['id','date']); b=a.groupby('id').shift(-1); ok=(b.date-a.date)==pd.Timedelta(days=1); a['w']=(b.PREC-a.PREC).where(ok); a.loc[(a.w<-3)|(a.w>250),'w']=np.nan; a['w']=a.w.clip(lower=0); put(w,a,'w') # date = the day that starts at 06Z
    a=pd.read_parquet('obs/ghcn.parquet'); put(w,a[a.el=='PRCP'],'v',.1); put(n,a[a.el=='SNOW'],'v',1/25.4); n[n>60]=np.nan
    return D,w,s,n
SHIFT={'SNTL':0,'ASWS':0,'GHCN-CA':0,'GHCN':1}
def pair(o,D,L): # observations lined up with every run's day L: runs x stations
    out=np.full((len(RUNS),N),np.nan,'f4'); 
    for net,k in SHIFT.items():
        i=((RT-D[0]).days.values)+L-1+k; m=NET==net; out[:,m]=o[i][:,m]
    return out
def mix(R,w): # models on axis 1
    f=np.isfinite(R); ww=np.asarray(w,float).reshape((1,-1)+(1,)*(R.ndim-2)); s=(f*ww).sum(1); return (np.where(f,R,0)*ww).sum(1)/np.where(s>0,s,np.nan)
def boot(num,den,day,n=1000,seed=0): # percent change of a mean, resampling whole days
    u,j=np.unique(day,return_inverse=True); a=np.bincount(j,num,len(u)); b=np.bincount(j,den,len(u)); r=np.random.default_rng(seed).integers(0,len(u),(n,len(u))); return np.quantile(a[r].sum(1)/b[r].sum(1)*100,[.05,.95])
def compare(new,old,y,day,big=12.7,sq=False):
    ok=np.isfinite(new)&np.isfinite(old)&np.isfinite(y); new,old,y,day=[v[ok].astype(float) for v in(new,old,y)]+[day[ok]]
    f=(lambda e:e*e) if sq else abs; a,b=f(new-y),f(old-y); lo,hi=boot(a-b,b,day); st=(y>=big)|(old>=big)|(new>=big); g=lambda v:round((v.sum()/y.sum()-1)*100,1)
    return dict(n=len(y),old=round(b.mean(),3),new=round(a.mean(),3),pct=round((a.sum()/b.sum()-1)*100,2),lo=round(lo,2),hi=round(hi,2),nbig=int(st.sum()),big=round((a[st].sum()/b[st].sum()-1)*100,2) if st.any() else np.nan,tot_old=g(old),tot_new=g(new))
