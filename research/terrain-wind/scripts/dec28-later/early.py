import warm,east,os; from east import *
PK=[(2.5,10),tuple(np.load('out/pickw.npy'))]; os.chdir('early')
g=pd.read_parquet('obs/ghcn.parquet'); g=g[g.ID.isin(ix)]; h=pd.to_numeric(g.OBS_TIME,errors='coerce').fillna(700); hr=(h//100+(h%100)/60).round().values; I=g.ID.map(ix).values; off=np.array([dict([('America/Chicago',6),('America/Denver',7)]).get(z,5) for z in p.tz.values.astype(object)])[I]
u=((pd.to_datetime(g.DATE.astype(str))+pd.to_timedelta(hr+off,unit='h')-pd.Timedelta('24h')).values.astype('datetime64[s]').astype('int64')); o=pd.DataFrame(dict(i=I,u=u,y=g.DATA_VALUE.values/25.4)); o=o[o.y<=48].drop_duplicates(['i','u']).reset_index(drop=True); east.o=o
MS=[m for m in MODELS if 'ecmwf' not in m]; s=pd.date_range('2023-10-31 06:00','2024-01-29 18:00',freq='h').astype('datetime64[s]').astype('int64').values; d=o[(o.u>=s[0])&(o.u+86400<=s[-1])].reset_index(drop=True); j=((d.u-s[0])//3600).values; i=d.i.values
c=lambda v:np.concatenate([np.zeros((len(v),1)),np.cumsum(np.nan_to_num(v),1,dtype='f8')],1); D=lambda C:C[i,j+25]-C[i,j+1]; S=np.zeros((2,len(d)));n=np.zeros(len(d));W=n.copy();T=n.copy()
for m in MS:
    q={'icon':'dwd_icon','gem':'cmc_gem_gdps'}.get(m,m); z=np.load(f'fc/st_{q}.npz'); t0=z['t'];dt=int(z['dt'])//3600; jj=np.minimum(np.searchsorted(t0,s),len(t0)-1); k=np.maximum(jj-1,0); good=(t0[jj]-s<dt*3600)&(t0[jj]>=s); f=((s-t0[k])/(dt*3600)).clip(0,1).astype('f4'); x=np.where(good,z['p'][:,jj]/dt,np.nan); t=np.where(good,z['c'][:,k]*(1-f)+z['c'][:,jj]*f if dt>1 else z['c'][:,jj],np.nan)+((el(z['E'])-EL)*.0065)[:,None]
    ok=D(c((np.isfinite(x)&np.isfinite(t))*1.))==24; n+=ok; W+=np.where(ok,D(c(x)),0); T+=np.where(ok,D(c(x*t)),0); print(m,round(ok.mean(),2),end='; ')
    for q in(0,1): S[q]+=np.where(ok,D(c(warm.inchw(x,t,*PK[q]))),0)
k=n>=6; d=d[k].reset_index(drop=True); d['x'],d['c'],d['w'],d['t'],d['set']=(S[0]/n)[k],(S[1]/n)[k],(W/n)[k]/25.4,(T/np.maximum(W,1e-3))[k],'2023-24 early'; print(len(d)); os.chdir('..')
P=pd.concat([d,pd.read_parquet('out/chkw.parquet')]); R=lambda l,d:rep(l,d.y.values,d.x.values,d.c.values,d.u.values//86400)
R('DECIDES Nov 23-Jan 24',d); [R('seen '+l,P[P.set==l]) for l in('25-26','2024','fall')]; R('ALL FOUR',P)
for r in p.reg.unique(): R(r,P[p.reg.values[P.i]==r]); R('   deciding',d[p.reg.values[d.i]==r])
hi=np.zeros(len(p),bool)
for r in p.reg.unique(): k=p.reg.values==r; hi[k]=EL[k]>=np.quantile(EL[k],2/3)
R('highest third',P[hi[P.i]]); R('above 2,300 ft',P[EL[P.i]>700])
for a,b in((-40,-3),(-3,-1),(-1,0),(0,1),(1,2),(2,30)): q=P[(P.t>a)&(P.t<=b)&(P.w>.02)]; print(a,b,'ratio',round(q.x.sum()/q.y.sum(),2),'->',round(q.c.sum()/q.y.sum(),2)); R('   ',q)
rep('6 in line',P.y.values,P.x.values,P.c.values,P.u.values//86400,6)
