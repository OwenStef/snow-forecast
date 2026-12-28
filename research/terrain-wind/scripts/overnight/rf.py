from joint import *
from lib import W2,EQ
g=pd.read_parquet('obs/ghcn.parquet'); g=g[(g.ELEMENT=='SNOW')&g.ID.isin(ix)]; h=pd.to_numeric(g.OBS_TIME,errors='coerce').fillna(700); hr=(h//100+(h%100)/60).round(); dt=pd.to_datetime(g.DATE.astype(str))
o=pd.DataFrame(dict(i=g.ID.map(ix).values,u=(dt+pd.to_timedelta(hr+np.where(p.lon.values[g.ID.map(ix).values]<-114.5,8,7),unit='h')-pd.Timedelta('24h')).values.astype('datetime64[s]').astype('int64'),y=g.DATA_VALUE.values/25.4)); o=o[o.u>=pd.Timestamp('2026-09-26').timestamp()].drop_duplicates(['i','u'])
days=pd.date_range('2026-09-25','2026-12-26'); d0=int(days[0].timestamp()); A=np.stack([np.load(f'out/A_{m}.npy',mmap_mode='r')[:,2] for m in MODELS],1) # day,model,station,hour
Y=o.set_index(['i','u']).y; out=[]
for n in(1,2,3,5):
  for L in(1,2,3,4,5,6,7):
    if L+n-1>7: continue
    w=o.copy(); y=np.zeros(len(w)); 
    for k in range(n): y=y+Y.reindex(pd.MultiIndex.from_arrays([w.i,w.u+86400*k])).values
    w['y']=y; w=w[np.isfinite(y)]; r=(w.u-d0)//86400-(L-1); h=(w.u-d0)%86400//3600+24*(L-1); ok=((r>=0)&(r<len(days))&(h+24*n<=195)).values; w,r,h=w[ok],r[ok].values,h[ok].values
    X=A[r,:,w.i.values,h+24*n]-A[r,:,w.i.values,h]; dd=np.stack([mix(A[r,:,w.i.values,h+24*(k+1)]-A[r,:,w.i.values,h+24*k],W1 if L+k==1 else W2 if L+k<=4 else EQ) for k in range(n)]).sum(0)
    nn=np.isfinite(X).sum(1); f=pd.DataFrame(dict(i=w.i.values,u=w.u.values,y=w.y.values,n=n,L=L,I=dd,lo=np.nanmin(X,1),hi=np.nanmax(X,1),k=nn)); out.append(f[(f.k>=6)&np.isfinite(f.I)&(f.y<=60*n)])
f=pd.concat(out); f['z']=p.elev.values[f.i]/.3048; f.to_parquet('out/rf.parquet')
print(f.groupby(['n','L']).agg(N=('y','size'),big=('I',lambda v:(v>=3).sum())).T.to_string())
f['late']=f.u>=pd.Timestamp('2026-11-21').timestamp()
def cov(t): return f"n{len(t)} under {100*(t.y<t.lo-.05).mean():.0f} in {100*((t.y>=t.lo-.05)&(t.y<=t.hi+.05)).mean():.0f} over {100*(t.y>t.hi+.05).mean():.0f} | fc {t.I.mean():.1f} obs {t.y.mean():.1f}"
for n in(1,3,5):
  for L in(1,2,3,5):
    t=f[(f.n==n)&(f.L==L)]
    if len(t): print(n,'day(s) from day',L,'|1-3:',cov(t[t.I.between(1,3)]),'|3-6:',cov(t[t.I.between(3,6)]),'|6+:',cov(t[t.I>6]))
