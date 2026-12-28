import numpy as np,pandas as pd,sys,os
M=['ncep_nbm_conus','ncep_hrrr_conus','ukmo_global_deterministic_10km','ecmwf_aifs025_single','dwd_icon','ncep_gfs013','ecmwf_ifs025','cmc_gem_gdps','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']
m=M[int(sys.argv[1])]; p=pd.read_csv('points.csv'); ix=dict(zip(p.id,p.index))
z=np.load(f'fc/{m}.npz'); dt=int(z['dt']); t=z['t']; s=dt//3600; E=z['E'].copy(); E[E<=-999]=0
T=z['temperature_2m']-0.0065*(p.elev.values-E)[:,None].astype('f4'); R=z['relative_humidity_2m']; P=z['precipitation']
def at(A,i,h,kind):                      # h = epoch hours; rows i
    if s==1:
        k=np.searchsorted(t,h*3600); k=np.clip(k,0,len(t)-1); v=A[i,k]; return np.where(t[k]==h*3600,v,np.nan)
    if kind=='P':
        q=-(-h*3600//dt)*dt; k=np.clip(np.searchsorted(t,q),0,len(t)-1); return np.where(t[k]==q,A[i,k]/s,np.nan)
    q=h*3600//dt*dt; k=np.clip(np.searchsorted(t,q),1,len(t)-3); f=((h*3600-q)/dt).astype('f4'); a,b,c,d=(A[i,k+j] for j in(-1,0,1,2)); a=np.where(np.isfinite(a),a,b); d=np.where(np.isfinite(d),d,c)
    v=b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a))); v=np.where(f==0,b,v); v=np.where(t[k]==q,v,np.nan); return np.clip(v,0,100) if kind=='R' else v
o=pd.read_parquet('obs/hourly.parquet'); o=o[o.STATION.isin(ix)&o.kind.isin(['R','S'])&(o.hour>='2024-10-31')].reset_index(drop=True)
i=o.STATION.map(ix).values; h=(o.hour.values.astype('datetime64[h]').astype('int64'))
np.savez(f'fc/air_{int(sys.argv[1])}.npz',**{k:at(A,i,h,k).astype('f4') for k,A in(('T',T),('R',R),('P',P))})
if not os.path.exists(f'fc/air.parquet') or 'sno' in 'sno': o.to_parquet('fc/air.parquet')
d=pd.read_parquet('obs/snotel.parquet').sort_values(['st','date']); d['date']=pd.to_datetime(d.date); g=d.groupby('st'); ok=g.date.diff()==pd.Timedelta('1D')
d['pr']=g.PREC.diff().where(ok); d['sw']=g.WTEQ.diff().where(ok); d['pre']=g.WTEQ.shift(1); d['pr_next']=g.pr.shift(-1); d=d[(d.pr>=0.1)&d.st.isin(ix)&d.date.dt.month.isin([11,12,1,2,3,4])].reset_index(drop=True)
i=d.st.map(ix).values; z0=(d.date.values.astype('datetime64[h]').astype('int64')-p.tz.values[i].astype(int)); hh=z0[:,None]+np.arange(1,25); I=np.repeat(i[:,None],24,1)
np.savez(f'fc/sno_{int(sys.argv[1])}.npz',**{k:at(A,I,hh,k).astype('f4') for k,A in(('T',T),('R',R),('P',P))})
if not os.path.exists(f'fc/air.parquet') or 'sno' in 'sno': d.to_parquet('fc/sno.parquet')
print(m,len(o),len(d))
