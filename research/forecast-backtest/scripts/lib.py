import numpy as np,pandas as pd
from build import MODELS
p=pd.read_csv('points.csv'); G={'alaska':'alaska','bc-alaska':'alaska','canada-bc':'canada-bc','canada-alberta':'canada-alberta','canada-east':'canada-east','vermont':'northeast','new-england':'northeast','new-york':'northeast','bc-new-england':'northeast','midwest':'midwest','mid-atlantic':'mid-atlantic','hokkaido':'japan','honshu':'japan','france':'alps','switzerland':'alps','austria':'alps','italy':'alps','spain':'spain','scandinavia':'scandinavia'}
p['g']=[('alaska' if ':AK:' in a else 'west') if s=='SNTL' else G.get(r,'west-valley') for a,s,r in zip(p.id,p.src,p.region)]
p.loc[(p.g=='canada-bc')&False,'g']=''
LIVE={'ecmwf_ifs025':[.7,.5],'ecmwf_aifs025_single':[1,1.8],'ncep_gfs013':[.8,.7],'ncep_nbm_conus':[2.5,2],'ncep_hrrr_conus':[1.7,1],'icon':[1,1.1],'gem':[.7,.8],'ukmo_global_deterministic_10km':[1.7,1.8],'meteofrance_arpege_world025':[.6,.5],'jma_gsm':[.4,.2],'cma_grapes_global':[.1,.4]}
W1=np.array([LIVE[m][0] for m in MODELS]); W2=np.array([LIVE[m][1] for m in MODELS]); EQ=np.ones(11)
def mix(R,w): # R rows x models (x kinds)
    f=np.isfinite(R); ww=w.reshape((1,-1)+(1,)*(R.ndim-2)); s=(f*ww).sum(1); return np.where(f,R,0).__mul__(ww).sum(1)/np.where(s>0,s,np.nan)
def boot(d,day,n=1000,seed=0): # d = per-row miss difference; resample whole days
    u,ix=np.unique(day,return_inverse=True); a=np.bincount(ix,d,len(u)); c=np.bincount(ix,minlength=len(u)); r=np.random.default_rng(seed).integers(0,len(u),(n,len(u))); return a[r].sum(1)/c[r].sum(1)
def compare(new,old,y,day,big=12.7):
    ok=np.isfinite(new)&np.isfinite(old)&np.isfinite(y); new,old,y,day=new[ok],old[ok],y[ok],day[ok]; a,b=abs(new-y),abs(old-y); m=b.mean(); q=boot(a-b,day)/m*100; st=(y>=big)|(old>=big)|(new>=big)
    return dict(n=len(y),days=len(np.unique(day)),old=round(m,3),new=round(a.mean(),3),pct=round((a.mean()/m-1)*100,2),lo=round(np.quantile(q,.05),2),hi=round(np.quantile(q,.95),2),nst=int(st.sum()),storm=round((a[st].mean()/b[st].mean()-1)*100,2) if st.any() else None,bias_old=round((old.sum()/y.sum()-1)*100,1),bias_new=round((new.sum()/y.sum()-1)*100,1),stormbias_old=round((old[st].sum()/y[st].sum()-1)*100,1),stormbias_new=round((new[st].sum()/y[st].sum()-1)*100,1))
