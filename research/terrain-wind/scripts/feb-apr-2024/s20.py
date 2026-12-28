import sys; sys.path.insert(0,'/home/user/bt'); import numpy as np,pandas as pd
MODELS=['ecmwf_ifs025','ncep_gfs013','ncep_nbm_conus','ncep_hrrr_conus','icon','gem','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']
W={'h':np.array([1,.5,3.6,.5,1.7,.5,.5,.6,.5,1.]),'l':np.array([1,.5,5,.5,.6,.5,.8,.7,.5,.5])}; p=pd.read_csv('points.csv'); EL=p.elev.values; ix={a:i for i,a in enumerate(p.id)}
a=pd.read_parquet('obs/sn.parquet'); s=pd.read_csv('../bt/obs/snotel_st.csv').set_index('stationTriplet'); a['u']=(pd.to_datetime(a.date)-pd.to_timedelta(a.st.map(s.dataTimeZone).fillna(-8).astype(int),unit='h')).values.astype('datetime64[s]').astype('int64'); a['net']='SNOTEL'
b=pd.read_parquet('obs/ie.parquet').rename(columns={'station':'st','day':'date','max_temp_f':'TMAX','min_temp_f':'TMIN'}); b['date']=b.date.astype(str); i=b.st.map(ix).values; z=np.where(p.net.fillna('').str[:2].values[i]=='AZ','America/Phoenix',np.where(p.lon.values[i]<-114.5,'America/Los_Angeles','America/Denver')); b['u']=0
for q in np.unique(z): k=z==q; b.loc[k,'u']=pd.to_datetime(b.date[k]).dt.tz_localize(q).dt.tz_convert('UTC').dt.tz_localize(None).values.astype('datetime64[s]').astype('int64')
b['net']='other 602'; o=pd.concat([a,b])[['st','date','TMAX','TMIN','u','net']].dropna(); o['i']=o.st.map(ix); o=o[(o.date>='2024-02-03')&(o.date<='2024-04-30')&o.TMAX.between(-40,105)&o.TMIN.between(-50,82)&(o.TMAX-o.TMIN).between(.5,70)].drop_duplicates(['st','date']).reset_index(drop=True)
H=np.full((len(o),10),np.nan); L=H.copy()
for q,m in enumerate(MODELS):
    z=np.load(f"fc/st_{dict(icon='dwd_icon',gem='cmc_gem_gdps').get(m,m)}.npz"); t,c,E=z['t'],z['c'],z['E']; E=np.where(np.isfinite(E)&(E>-900),E,EL); dt=int(z['dt']); n=86400//dt; j=np.searchsorted(t,o.u.values); ok=j+n<len(t); I=o.i.values[ok]; B=np.stack([c[I,j[ok]+k] for k in range(n+1)]); d=(E-EL)[I]*.0065; H[ok,q],L[ok,q]=(B.max(0)+d)*1.8+32,(B.min(0)+d)*1.8+32
def av(X,w): f=np.isfinite(X); return (np.where(f,X,0)*w).sum(1)/(f*w).sum(1)
g=(np.isfinite(H).sum(1)>=7); o,H,L=o[g].reset_index(drop=True),H[g],L[g]; h,l=av(H,W['h']),av(L,W['l']); r=h-l; day=pd.to_datetime(o.date).values.astype('datetime64[D]'); mo=pd.to_datetime(o.date).dt.month.values; ski=p.ski.values[o.i]==True
def rep(t,y,b,c,k):
    k=k&(abs(b-y)<30); e,e0=abs(c-y)[k],abs(b-y)[k]; u,ii=np.unique(day[k],return_inverse=True); R=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); z=100*(np.bincount(ii,e)[R].sum(1)/np.bincount(ii,e0)[R].sum(1)-1); print(f'{t:34s} n{k.sum()} {e0.mean():.2f}->{e.mean():.2f} {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) 8F+ {100*(e0>8).mean():.2f}->{100*(e>8).mean():.2f}% bias {(b-y)[k].mean():+.1f}->{(c-y)[k].mean():+.1f}')
eh,el=av(H,np.ones(10)),av(L,np.ones(10))
for N in('SNOTEL','other 602'):
    k=(o.net==N).values; rep('HIGH today vs equal '+N,o.TMAX.values,eh,h+1.6,k); rep('LOW today vs equal '+N,o.TMIN.values,el,l,k); rep('HIGH swing '+N,o.TMAX.values,h+1.6,h-.13+.11*r,k); rep('LOW swing '+N,o.TMIN.values,l,l+1.84-.12*r,k)
rep('HIGH swing near ski',o.TMAX.values,h+1.6,h-.13+.11*r,ski); rep('LOW swing near ski',o.TMIN.values,l,l+1.84-.12*r,ski)
