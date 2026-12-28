from score import *
D=load('PR');DS=load('SW');DI=load('IN');w=np.isin(reg,WEST);sn=S.src.values[o.k.values]=='awdb'; dd=pd.to_datetime(o.t0,unit='s')
half=(dd>='2026-11-10').values
from scipy.optimize import nnls
print('forward test: fit before Nov 8, test after Nov 10')
for nm,DD,yc in (('precip',D,'PRCP'),('snowwater',DS,'WTEQ')):
  y0=o[yc].values
  for L in range(7):
    ms=[m for m in avail(DD,L,w&sn&np.isfinite(y0)) if m!='nws'];i=sample(DD,y0,w&sn,L,ms);X=np.array([DD[m][i,L] for m in ms]).T;y=y0[i];h=half[i];tr=(dd<'2026-11-08').values[i]
    c=nnls(X[tr],y[tr])[0];c/=c.sum(); hv=np.array([2. if m in('ncep_nbm_conus','ukmo_global_deterministic_10km','ecmwf_aifs025_single') else 1. for m in ms]); hv/=hv.sum()
    r={k:round(stats(f[h],y[h])['err'],3) for k,f in (('equal',X.mean(1)),('fitted',X@c),('double3',X@hv),('median',np.median(X,1)),('ECMWF',X[:,0]))}
    print(nm,L+1,h.sum(),r)
print('West days >=1in obs, day1/2: total fc/obs')
y=o.PRCP.values
for L in (0,1,2):
    ms=avail(D,L,w&sn&np.isfinite(y));i=sample(D,y,w&sn,L,ms);b=y[i]>=25.4;print(L+1,b.sum(),{N[m]:round(float(D[m][i,L][b].sum()/y[i][b].sum()),2) for m in ms}, 'hit(>=0.5in fc)',{N[m]:round(float((D[m][i,L][b]>=12.7).mean()),2) for m in ms},'false alarm: fc>=.5in obs<.1in share',{N[m]:round(float((y[i][D[m][i,L]>=12.7]<2.54).mean()),3) for m in ms})
# three day totals day1-3 per station
print('3-day totals'); 
ds=pd.DataFrame({'k':o.k,'d':day,'i':range(len(o))})[(w&sn)]; piv=ds.set_index(['k','d']).i
idx=[(a,piv.get((k,d+1)),piv.get((k,d+2))) for (k,d),a in piv.items() if d%3==0]; idx=np.array([t for t in idx if None not in t],int)
ms=avail(D,2,w&sn&np.isfinite(y)); Y=y[idx].sum(1); F={m:D[m][idx[:,0],0]+D[m][idx[:,1],1]+D[m][idx[:,2],2] for m in ms}; ok=np.isfinite(Y)&np.all([np.isfinite(f) for f in F.values()],0); F['A']=np.mean(list(F.values()),0)
print(ok.sum(),{N.get(m,m):round(stats(f[ok],Y[ok])['err'],2) for m,f in F.items()})
k=S.index[S.id=='637:ID:SNTL'][0]; a=pd.read_pickle('awdb.pkl');a=a[(a.id=='637:ID:SNTL')&(a.el=='SNWD')].copy();a['date']=pd.to_datetime(a.date.str[:10]);s=a.set_index('date').v.astype(float);up=s.diff().clip(lower=0)
i=np.where((o.k.values==k)&(dd>='2026-11-01').values)[0]; q=pd.DataFrame({'date':(dd[i]-pd.Timedelta(hours=8)).dt.normalize().values,'NWS':DI['nws'][i,0],'EC':DI['ecmwf_ifs025'][i,0],'AVG':np.nanmean([DI[m][i,0] for m in M if m!='nws'],0),'swe':o.WTEQ.values[i]/25.4}).set_index('date'); q['depthgain']=up.reindex(q.index); q=q.dropna(); print('MCS snow Nov1+',len(q),q.sum().round(1).to_dict())
i=np.where(o.k.values==k)[0]; f=D['nws'][i,0];yy=y[i];ok=np.isfinite(f)&np.isfinite(yy); f=f[ok]/25.4;yy=yy[ok]/25.4; e=D['ecmwf_ifs025'][i,0][ok]/25.4; wet=(f>=.1)|(yy>=.1); print('MCS wet days',wet.sum(),'NWS over',(f-yy)[wet].__gt__(.05).sum(),'under',((f-yy)[wet]<-.05).sum(),'EC over',((e-yy)[wet]>.05).sum(),'under',((e-yy)[wet]<-.05).sum(), 'closer NWS',(abs(f-yy)[wet]<abs(e-yy)[wet]).sum())
