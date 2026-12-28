import numpy as np,pandas as pd,warnings;warnings.filterwarnings('ignore')
from scipy.optimize import nnls,minimize
from concurrent.futures import ProcessPoolExecutor
o=pd.read_pickle('obs.pkl');S=pd.read_pickle('S.pkl');s=(S.region.values[o.k]=='alaska');M=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','dwd_icon','cmc_gem_gdps_15km','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']
Q=o[s];area=S.area.values[Q.k];wk=(Q.t0.values//86400-Q.t0.values.min()//86400)//7
def job(a):
    tgt,key,l=a;X=np.array([np.load(f'lead_{m}.npz')[key][s,l-1]/25.4 for m in M]).T;use=np.isfinite(X).mean(0)>.6;X=X[:,use];y=Q[tgt].values/25.4;ok=np.isfinite(y)&np.isfinite(X).all(1);X,y,ar,w=X[ok],y[ok],area[ok],wk[ok];b=X.mean(1);n=X.shape[1]
    def one(tr):c=np.clip(y[tr].sum()/b[tr].sum(),.4,1.2);return b*c
    def wts(tr):
        r=np.sqrt(.3*(X[tr]**2).sum()/n);c=nnls(np.r_[X[tr],r*np.eye(n)],np.r_[y[tr],r*np.ones(n)/n*y[tr].sum()/b[tr].sum()])[0];return X@c
    def pw(tr):
        L=lambda q:abs(q[0]*b[tr]**q[1]-y[tr]).sum()/abs(b[tr]-y[tr]).sum()+((q[0]*b[tr]**q[1]-y[tr])**2).sum()/((b[tr]-y[tr])**2).sum();q=minimize(L,[.8,1.2],method='Nelder-Mead').x;return q[0]*b**np.clip(q[1],.5,2)
    out=[f'{tgt} day {l} n {len(y)} fc/obs {b.sum()/y.sum():.2f}'];st=(y>=.5)|(b>=.5);big=y>=1
    for nm,g in(('one',one),('weights',wts),('power',pw)):
        f=np.zeros(len(y))
        for t in np.unique(w):
            for A in np.unique(ar):
                te=(w==t)&(ar==A)
                if te.any():f[te]=g((abs(w-t)>1)&(ar!=A))[te]
        e=lambda z,p=1:(abs(f-y)**p)[z].sum()/(abs(b-y)**p)[z].sum()*100-100;uw=np.unique(w);u=np.array([[(abs(f-y))[(w==t)&st].sum(),(abs(b-y))[(w==t)&st].sum()] for t in uw]);z=u[np.random.default_rng(0).integers(0,len(uw),(800,len(uw)))].sum(1);c=np.percentile((z[:,0]/z[:,1]-1)*100,[5,95])
        out.append(f'   {nm:8s} other weeks+areas: all {e(st|~st):+.0f} storm {e(st):+.0f}[{c[0]:+.0f},{c[1]:+.0f}] mse {e(st|~st,2):+.0f} bias {f.sum()/y.sum():.2f} fc>=1in obs/fc {y[b>=1].sum()/b[b>=1].sum():.2f}->{y[f>=1].sum()/max(f[f>=1].sum(),.01):.2f} obs>=1in err {e(big):+.0f}'+(f' final x{y.sum()/b.sum():.2f}' if nm=='one' else ''))
    return '\n'.join(out)
if __name__=='__main__':
    with ProcessPoolExecutor(3) as e:
        for r in e.map(job,[('PRCP','PR',l) for l in(1,2,3,4,5,6,7)]+[('WTEQ','SW',l) for l in(1,2,3,5,7)]):print(r)
