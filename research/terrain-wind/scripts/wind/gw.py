import pandas as pd,numpy as np
from scipy.optimize import nnls
M=['ecmwf_ifs025','ncep_gfs025','ncep_nbm_conus','ncep_hrrr_conus','dwd_icon','ukmo_global_deterministic_10km','meteofrance_arpege_world025','cma_grapes_global','gem']
def L(f): d=pd.read_parquet(f'big/{f}.parquet').rename(columns={'cmc_gem_gdps':'gem','cmc_gem_gdps_15km':'gem'}); [d.__setitem__(m,np.nan) for m in M if m not in d]; return d.reset_index(drop=True)
f=L('table_fall'); w=L('table_winter'); f2,f3=L('table_fall2'),L('table_fall3'); a=f[f.day<='2026-11-20']; late=f[f.day>='2026-11-21']; T=pd.read_csv('big/terr.csv').set_index('id'); ski=set(pd.read_csv('ski12.csv').id); ex=set(T.index[(T.tpi2000>50)&(T.tpi500>10)])
def av(d,v): X=d[M].values; ok=np.isfinite(X); return (np.where(ok,X,0)*v).sum(1)/(ok*v).sum(1)
E=np.ones(9); G={f'NBM x{k}':np.where(np.array(M)=='ncep_nbm_conus',k,1.) for k in(2,3,4,6,10)}; G['snow weights']=np.array([.7,.8,2.5,1.7,1.,1.7,.6,.1,.7])
t=a[a[M].notna().all(axis=1)]; X=t[M].values; X=np.vstack([X,1e5*np.ones(9)]); v,_=nnls(X,np.r_[t.obs.values,1e5]); G['fitted']=.5*v/v.sum()+.5/9
def sc(d,v,lab,full=True):
    y=d.obs.values; x,c=av(d,E),av(d,v); e,e0=abs(c-y),abs(x-y); u,ii=np.unique(d.day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(2000,len(u)))
    q=lambda p,s:(100*(np.bincount(ii,p)[r].sum(1)/np.bincount(ii,s)[r].sum(1)-1)); z=q(e,e0); s=(c-y)**2,(x-y)**2; o=f'{lab:26s} n {len(d):6d} miss {e0.mean():.2f} {100*(e.mean()/e0.mean()-1):+.2f}% ({np.quantile(z,.025):+.2f} to {np.quantile(z,.975):+.2f}) squared {100*(s[0].mean()/s[1].mean()-1):+.1f}% bias {(x-y).mean():+.1f} -> {(c-y).mean():+.1f}'
    for k in(35,45,55):
        def et(p): h=((p>=k)&(y>=k)).sum(); fa=((p>=k)&(y<k)).sum(); m=((p<k)&(y>=k)).sum(); rr=(h+fa)*(h+m)/len(y); return (h-rr)/(h+fa+m-rr),h,fa
        A,B=et(x),et(c); o+=f' | {k}: {A[0]:.3f}->{B[0]:.3f} ({A[1]}/{A[2]} -> {B[1]}/{B[2]})'
    print(o)
if __name__=='__main__':
    print('alone, tuning:',{m:round(abs(a[m]-a.obs).mean(),2) for m in M},'equal',round(abs(av(a,E)-a.obs).mean(),2)); print('fitted weights',dict(zip(M,G['fitted'].round(2)))); S={}
    for n,v in G.items(): S[n]=100*(abs(av(a,v)-a.obs).mean()/abs(av(a,E)-a.obs).mean()-1); sc(a,v,'tuning '+n)
    lo=min(S.values()); pick=next(n for n in S if S[n]<=lo+.3); print('PICK',pick); v=G[pick]
    for lab,d in(('late fall day 1',late),('last winter',w),('late fall day 2',f2),('late fall day 3',f3)):
        print(); sc(d,v,lab); sc(d[d.id.isin(ski)],v,'  near ski areas'); sc(d[d.id.isin(ex)],v,'  exposed')
