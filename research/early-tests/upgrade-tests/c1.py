from lib import *
import warnings;warnings.filterwarnings('ignore')
from scipy.optimize import nnls
from concurrent.futures import ProcessPoolExecutor
def snow(P,T):return P/25.4*np.clip((2.5-T)/2,0,1)
def ridge(X,y,lam=.1):
    n=X.shape[1];s=np.sqrt(lam*(X**2).sum()/n);return nnls(np.r_[X,s*np.eye(n)],np.r_[y,s*np.ones(n)/n*(y.sum()/X.mean(1).sum())])[0]
FIX=dict(zip(MS,(1,1.5,1,3,2,1,1,2,.5,.5,.5)))
def run(l):
    ms=[];P=[];W=[];I=[]
    for m in MS:
        z=np.load(f'T_{m}.npz');p,t=z['P'][:,l-1],z['T'][:,l-1]
        if np.isfinite(p).all(1).mean()<.6:continue
        ms.append(m);s=snow(p,t);P.append(p.sum(1)/25.4);W.append(s.sum(1));I.append((s*np.clip(10-.55*t,8,18)).sum(1))
    P,W,I=[np.stack(a,1) for a in(P,W,I)];ok=np.isfinite(P).all(1)&np.isfinite(W).all(1);sp=ok&awdb&np.isfinite(PR);out=[f'== day {l}'];fx=np.array([FIX[m] for m in ms],float);fx/=fx.sum()
    mt=~awdb&(elev>1500)
    for nm,sel,X,y,big in(('water SNOTEL',sp,P,PR,1),('snow water SNOTEL',ok&awdb&np.isfinite(SW),W,SW,1),('inches all gauges',ok&~awdb&np.isfinite(SN),I,SN,6),('inches gauges >4900ft',ok&mt&np.isfinite(SN),I,SN,6),('rain+snow gauges >4900ft',ok&mt&np.isfinite(PR),P,PR,1)):
        w=wk[sel];X=X[sel];y=y[sel];E=X.mean(1);st=(y>=big/2)|(E>=big/2)
        F={k_:np.zeros(len(y)) for k_ in('fit','fit normalised','boost only')};F['fixed']=X@fx
        for t in np.unique(w):
            tr=sp&(abs(wk-t)>1);q=ridge(P[tr],PR[tr]);a=w==t;F['fit'][a]=X[a]@q;F['fit normalised'][a]=X[a]@(q/q.sum());b=PR[tr].sum()/P[tr].mean(1).sum();F['boost only'][a]=E[a]*b
        F['fixed x1.1']=F['fixed']*1.1
        h=w>=7;early=sp&(wk<6);q=ridge(P[early],PR[early]);F['FWD fit']=X@q;F['FWD norm']=X@(q/q.sum())
        uw=np.unique(w);ii=np.random.default_rng(0).integers(0,len(uw),(800,len(uw)));out.append(f'-- {nm} storm n {st.sum()} equal: err {abs(E-y).sum()/y.sum():.3f} storm {abs(E-y)[st].sum()/y[st].sum():.3f} bias {E.sum()/y.sum():.2f} bigfc/obs {E[y>=big].sum()/y[y>=big].sum():.2f}')
        for n,f in F.items():
            sub=h if 'FWD' in n else np.ones(len(y),bool)
            def c(g,s):
                a=np.array([[g(f)[(w==t)&s&sub].sum(),g(E)[(w==t)&s&sub].sum()] for t in uw]);b=a[ii].sum(1);p=np.percentile((b[:,0]/b[:,1]-1)*100,[5,95]);return f'{(a[:,0].sum()/a[:,1].sum()-1)*100:+.1f} [{p[0]:+.1f},{p[1]:+.1f}]'
            A=lambda f:abs(f-y);Q=lambda f:(f-y)**2
            out.append(f'   {n:15s} all {c(A,sub)} storm {c(A,st)} mse {c(Q,sub)} bias {f[sub].sum()/y[sub].sum():.2f} big {f[(y>=big)&sub].sum()/y[(y>=big)&sub].sum():.2f}')
    return '\n'.join(out)
if __name__=='__main__':
    with ProcessPoolExecutor(3) as e:
        for r in e.map(run,(1,2,3,4,5)):print(r,flush=True)
