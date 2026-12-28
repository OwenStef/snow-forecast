from lib import *
import warnings;warnings.filterwarnings('ignore')
from scipy.optimize import nnls
from concurrent.futures import ProcessPoolExecutor
nm=[m.split('_')[1][:6] if m[0]!='u' else 'ukmo' for m in MS]
def run(ld):
    P=[np.load(f'T_{m}.npz')['P'][:,ld-1].sum(1)/25.4 for m in MS];s0=awdb&np.isfinite(PR)
    use=[i for i in range(11) if np.isfinite(P[i][s0]).mean()>.6];X=np.array([P[i] for i in use]).T;s=s0&np.isfinite(X).all(1);X=X[s];y=PR[s];w=wk[s];names=[MS[i] for i in use]
    E=X.mean(1);out=[f'== day {ld} n={len(y)}, obs>=1in {(y>=1).sum()}']
    b=[-1,.1,.25,.5,.75,1,1.5,2,9];c=pd.cut(E,b);out.append('mean observed/forecast by AVERAGE size: '+' '.join(f'{i.left}-{i.right}:{y[c==i].sum()/E[c==i].sum():.2f}(n{(c==i).sum()})' for i in c.categories))
    for i,m in enumerate(names):
        if m in('ecmwf_ifs025','ncep_hrrr_conus','ncep_nbm_conus','ncep_gfs013'):out.append(f'   {m} fcst>=1: obs/fc {y[X[:,i]>=1].sum()/X[X[:,i]>=1,i].sum():.2f} n{(X[:,i]>=1).sum()}; obs>=1: fc/obs {X[y>=1,i].sum()/y[y>=1].sum():.2f}')
    F={'equal':E}
    def W(d):
        v=np.array([d.get(m,1.) for m in names]);return X@(v/v.sum())
    hn=lambda a:W({'ncep_hrrr_conus':a,'ncep_nbm_conus':a})
    F['HN x2']=hn(2);F['HN x3']=hn(3);F['N x3']=W({'ncep_nbm_conus':3})
    r=np.clip((E-.3)/.4,0,1);F['HN x3 if stormy']=E*(1-r)+hn(3)*r
    F['HN x5 if stormy']=E*(1-r)+hn(5)*r
    srt=np.sort(X,1);F['mean top half']=srt[:,len(use)//2:].mean(1);F['stormy top half']=E*(1-r)+F['mean top half']*r
    for k_ in('nnls','nnls wet','nnls stormy','stretch'):F[k_]=np.zeros(len(y))
    for t in np.unique(w):
        te=w==t;tr=abs(w-t)>1
        q=nnls(X[tr],y[tr])[0];F['nnls'][te]=X[te]@q
        z=tr&(E>.25);q2=nnls(X[z],y[z])[0];F['nnls stormy'][te]=(E*(1-r)+(X@q2)*r)[te]
        F['nnls wet'][te]=X[te]@q2
        A=np.c_[E,np.clip(E-.5,0,None)];q3=np.linalg.lstsq(A[tr],y[tr],rcond=None)[0];F['stretch'][te]=A[te]@q3
    st=(y>=.5)|(E>=.5);bw=[(w==t) for t in np.unique(w)];rng=np.random.default_rng(0);ii=rng.integers(0,len(bw),(1000,len(bw)))
    for n_,f in F.items():
        def ci(sel,sq):
            g=(lambda f:(f-y)**2) if sq else (lambda f:abs(f-y));a=np.array([[g(f)[b_&sel].sum(),g(E)[b_&sel].sum()] for b_ in bw])[ii].sum(1);return np.percentile((a[:,0]/a[:,1]-1)*100,[5,50,95]).round(1).tolist()
        h=((f>=1)&(y>=1)).sum();out.append(f'{n_:18s} MAE {abs(f-y).sum()/y.sum():.3f} bias {f.sum()/y.sum():.2f} rmse {np.sqrt(((f-y)**2).mean()):.4f} | storm MAE {abs(f-y)[st].sum()/y[st].sum():.3f} big fc/obs {f[y>=1].sum()/y[y>=1].sum():.2f} csi1in {h/((f>=1)|(y>=1)).sum():.3f} | vs equal% storm MAE {ci(st,0)} all MAE {ci(st|~st,0)} MSE {ci(st|~st,1)}')
    return '\n'.join(out)
with ProcessPoolExecutor(3) as e:
    for r in e.map(run,(1,2,3,5)):print(r,flush=True)
