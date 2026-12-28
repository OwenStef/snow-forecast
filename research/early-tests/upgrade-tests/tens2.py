# extra hourly variables in the same windows as tens.py
import numpy as np,pandas as pd,os,sys
from concurrent.futures import ProcessPoolExecutor
o=pd.read_pickle('west.pkl');days=pd.date_range('2026-09-22','2026-12-24');D0=int(days[0].timestamp());k,t0=o.k.values,o.t0.values
def job(a):
    m,v,acc=a;O=np.full((len(o),5,24),np.nan,np.float32);miss=0
    for d in range(len(days)):
        r0=D0+d*86400;L=np.floor((t0-r0)/86400).astype(int)+1;s=np.where((L>=1)&(L<=5))[0]
        f=f'fc/{m}_{str(days[d])[:10]}_{v}.npz'
        if not len(s):continue
        if not os.path.exists(f):miss+=1;continue
        z=np.load(f);t,x=z['t'],z['v'];H=np.arange(r0,r0+86400*6,3600)
        if acc:
            st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]];j=np.searchsorted(t,H+3600);ok=j<len(t);jj=np.minimum(j,len(t)-1);ok&=st[jj]<=H;h=x[:,jj]*np.where(ok,3600/(t[jj]-st[jj]),np.nan)
        else:
            c=np.clip(np.searchsorted(t,H+3600),1,len(t)-1);fr=np.clip((H+3600-t[c-1])/(t[c]-t[c-1]),0,1);h=x[:,c-1]*(1-fr)+x[:,c]*fr;h=np.where(H+3600<=t[-1],h,np.nan)
        O[s,L[s]-1]=h[k[s][:,None],((t0[s]-r0)//3600).astype(int)[:,None]+np.arange(24)]
    np.save(f'X_{m}_{v}.npy',O);return m,v,'missing days',miss,'filled',round(float(np.isfinite(O[:,0]).mean()),2),'mean',float(np.nanmean(O[:,0])),'max',float(np.nanmax(O[:,0]))
J=[(m,v,a) for m in('ecmwf_ifs025','ncep_hrrr_conus','ncep_gfs013','ncep_nbm_conus') for v,a in(('relative_humidity_2m',0),('snowfall_water_equivalent',1))]+[('ecmwf_ifs025','temperature_700hPa',0),('ecmwf_ifs025','temperature_850hPa',0),('ncep_nbm_conus','snowfall',1)]
if __name__=='__main__':
    with ProcessPoolExecutor(3) as e:
        for r in e.map(job,J):print(*r,flush=True)
