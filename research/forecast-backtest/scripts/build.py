# station-day totals from the raw forecasts. lead: python3 build.py A ; joined: python3 build.py B
import numpy as np,pandas as pd,glob,os,sys
from concurrent.futures import ProcessPoolExecutor as P
MODELS=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','ncep_nbm_conus','ncep_hrrr_conus','icon','gem','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']
p=pd.read_csv('points.csv'); N=len(p); EL=p.elev.values
def parts(P1,T1,E): # hourly water mm, snow water mm, snow inches, by the site's rule at the station's height
    E=np.where(np.isfinite(E)&(E>-900),E,EL); t=T1+((E-EL)*.0065)[:,None]; sh=np.clip((2.5-t)/2,0,1); r=np.clip(10-.55*t,8,18); return P1,P1*sh,P1/25.4*sh*r
def hourly(ph,x,hr,t,H): # x[k] fell since step k-1. returns values for the hours ending 1..H
    out=np.full((N,H),np.nan,'f4'); tt=np.full((N,H),np.nan,'f4'); h=np.arange(1,H+1)
    g=int(ph[1]-ph[0])
    for k in range(len(ph)):
        a,b=(ph[k-1] if k else ph[0]-g),ph[k]
        lo,hi=max(a,0),min(b,H)
        if hi>lo: out[:,lo:hi]=(x[:,k]/(b-a))[:,None]
    j=np.clip(np.searchsorted(hr,h),1,len(hr)-1); f=np.clip((h-hr[j-1])/(hr[j]-hr[j-1]),0,1).astype('f4'); tt=t[:,j-1]*(1-f)+t[:,j]*f; tt[:,h>hr[-1]]=np.nan; return out,tt
def file(m,d):
    c={'icon':['dwd_icon_global_native','dwd_icon'],'gem':['cmc_gem_gdps_15km']}.get(m,[m])
    for q in c:
        if os.path.exists(f'fc/{q}_{d}.npz'): return q
H=195
def A(a):
    m,d=a; q=file(m,d)
    if not q: return m,d,None
    z=np.load(f'fc/{q}_{d}.npz'); E=np.load(f'fc/cell_{q}.npz')['E']; n=len(z['hr']) if 'hr' in z else 0; x,t=hourly(z['ph'],z['p'],z['th'],z['t'],H) if 'ph' in z else hourly(z['hr'][1:],z['p'][:,:n-1],z['hr'],z['t'],H); r=np.stack(parts(x,t,E)); r=np.where(np.isfinite(r).all(0),r,np.nan)
    return m,d,r.astype('f2' if 0 else 'f4')
def cum(r): # cumulative with gaps kept as NaN counts
    f=np.isfinite(r); z=np.zeros(r.shape[:-1]+(1,),'f4'); return np.concatenate([z,np.cumsum(np.where(f,r,0),-1,dtype='f8').astype('f4')],-1),np.concatenate([z,np.cumsum(f,-1)],-1).astype('i2')
def doA(m):
    days=[f'{d:%Y%m%d}' for d in pd.date_range('2026-09-25','2026-12-26')]; out=np.full((len(days),3,N,24,7),np.nan,'f4') if 0 else None
    res=[]
    for d in days:
        _,_,r=A((m,d))
        if r is None: res.append(np.full((3,N,H+1),np.nan,'f4')); continue
        c,n=cum(r); c[n!=np.arange(H+1)]=np.nan; res.append(c)
    a=np.stack(res); np.save(f'out/A_{m}.npy',a); return m,a.shape,round(float(np.isfinite(a[:,0,:,24]).mean()),3)
def doB(m):
    q={'icon':'dwd_icon','gem':'cmc_gem_gdps'}.get(m,m); z=np.load(f'fc/st_{q}.npz'); t0=z['t'];dt=int(z['dt'])//3600; g=pd.date_range('2024-10-28','2025-05-03',freq='h',inclusive='left').append(pd.date_range('2025-10-28','2026-05-03',freq='h',inclusive='left')); s=g.astype('datetime64[s]').astype('int64').values
    if dt==1: j=np.searchsorted(t0,s); assert (t0[j]==s).all(); x,t=z['p'][:,j],z['c'][:,j]
    else: # a value at time T covers the dt hours that end then
        j=np.searchsorted(t0,s); j=np.minimum(j,len(t0)-1); k=np.maximum(j-1,0); f=((s-t0[k])/(dt*3600)).clip(0,1).astype('f4'); good=(t0[j]-s<dt*3600)&(t0[j]>=s); x=np.where(good,z['p'][:,j]/dt,np.nan); t=np.where(good,z['c'][:,k]*(1-f)+z['c'][:,j]*f,np.nan)
    r=np.stack(parts(x.astype('f4'),t.astype('f4'),z['E'])); r=np.where(np.isfinite(r).all(0),r,np.nan); c,n=cum(r); np.save(f'out/B_{m}.npy',c); np.save(f'out/Bn_{m}.npy',n[0]); np.save('out/B_time.npy',s); return m,c.shape,round(float(np.isfinite(r[0]).mean()),3)
if __name__=='__main__':
    os.makedirs('out',exist_ok=True); w=sys.argv[1]; ms=sys.argv[2:] or MODELS
    with P(3) as ex:
        for r in ex.map(doA if w=='A' else doB,ms): print(r,flush=True)
