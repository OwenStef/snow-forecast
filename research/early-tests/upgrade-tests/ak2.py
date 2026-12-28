import numpy as np,pandas as pd,warnings;warnings.filterwarnings('ignore')
from scipy.optimize import nnls
o=pd.read_pickle('obs.pkl');S=pd.read_pickle('S.pkl');s=(S.region.values[o.k]=='alaska');M=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','dwd_icon','cmc_gem_gdps_15km','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']
Q=o[s];area=S.area.values[Q.k];wk=(Q.t0.values//86400-Q.t0.values.min()//86400)//7;sn=S.src.values[Q.k]=='awdb'
for tgt,key in(('PRCP','PR'),('WTEQ','SW')):
  for l in(1,2,3,5):
    X=np.array([np.load(f'lead_{m}.npz')[key][s,l-1]/25.4 for m in M]).T;use=np.isfinite(X).mean(0)>.6;X=X[:,use];y=Q[tgt].values/25.4;ok=np.isfinite(y)&np.isfinite(X).all(1);X,yy,a,w,kk=X[ok],y[ok],area[ok],wk[ok],Q.k.values[ok];b=X.mean(1);F={n:np.zeros(len(yy)) for n in('one factor','factor per area','weights','other areas')}
    for t in np.unique(w):
        te=w==t;tr=abs(w-t)>1;fac=lambda q:np.clip((yy[q].sum()+.5)/(b[q].sum()+.5),.4,1.2);F['one factor'][te]=b[te]*fac(tr)
        n=X.shape[1];r=np.sqrt(.3*(X[tr]**2).sum()/n);c=nnls(np.r_[X[tr],r*np.eye(n)],np.r_[yy[tr],r*np.ones(n)/n*fac(tr)])[0];F['weights'][te]=X[te]@c
        for g in np.unique(a):F['factor per area'][te&(a==g)]=b[te&(a==g)]*fac(tr&(a==g));F['other areas'][te&(a==g)]=b[te&(a==g)]*fac(tr&(a!=g))
    uw=np.unique(w);ii=np.random.default_rng(0).integers(0,len(uw),(1000,len(uw)))
    print(tgt,'day',l,'n',len(yy),'fc/obs',round(b.sum()/yy.sum(),2),{g:round(b[a==g].sum()/yy[a==g].sum(),2) for g in np.unique(a)},'err',round(abs(b-yy).sum()/yy.sum(),2))
    for n,f in F.items():
        out=[]
        for q,p in(('all',1),('mse',2)):
            u=np.array([[(abs(f-yy)**p)[w==t].sum(),(abs(b-yy)**p)[w==t].sum()] for t in uw]);z=u[ii].sum(1);out.append(f'{q} {(u[:,0].sum()/u[:,1].sum()-1)*100:+.0f}% {np.percentile((z[:,0]/z[:,1]-1)*100,[5,95]).round(0).tolist()}')
        big=yy>=1;print('   ',n,*out,'bias',round(f.sum()/yy.sum(),2),'big days fc/obs',round(f[big].sum()/yy[big].sum(),2),'was',round(b[big].sum()/yy[big].sum(),2),{g[:8]:f'{(abs(f-yy)[a==g].sum()/abs(b-yy)[a==g].sum()-1)*100:+.0f}%' for g in np.unique(a)})
