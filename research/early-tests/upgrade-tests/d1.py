# does humidity, upper-air temperature or wind improve the fluffiness step? leave-week-out regression on western gauges
from lib import *
import warnings;warnings.filterwarnings('ignore')
import tens2
from concurrent.futures import ProcessPoolExecutor
def run(l):
    P=[];I=[];T=[]
    for m in MS:
        z=np.load(f'T_{m}.npz');p,t=z['P'][:,l-1],z['T'][:,l-1]
        if np.isfinite(p).all(1).mean()<.6:continue
        P.append(p.sum(1)/25.4);I.append((p/25.4*np.clip((2.5-t)/2,0,1)*np.clip(10-.55*t,8,18)).sum(1));T.append(t.mean(1))
    P,I,T=[np.mean(a,0) for a in(P,I,T)];X=lambda m,v:np.load(f'X_{m}_{v}.npy',mmap_mode='r')[:,l-1].mean(1)
    rh=(X('ecmwf_ifs025','relative_humidity_2m')+X('ncep_gfs013','relative_humidity_2m')+X('ncep_nbm_conus','relative_humidity_2m'))/3;t7=X('ecmwf_ifs025','temperature_700hPa')
    u,v=[np.load(f'X_ncep_gfs013_wind_{c}_component_10m.npy',mmap_mode='r')[:,l-1] for c in'uv'];w=np.hypot(u,v).mean(1)
    s=~awdb&np.isfinite(SN)&np.isfinite(I+rh+t7+w);y=SN[s];b=I[s];W=wk[s];Z=dict(T=T[s]/5,rh=(rh[s]-85)/10,t7=(t7[s]+5)/5,wind=(w[s]-3)/2,wet=np.log(P[s]+.05)+1.5)
    out=[f'day {l} n {s.sum()} base err {abs(b-y).sum()/y.sum():.3f}']
    for nm,c in(('scale only',[]),('T',['T']),('rh',['rh']),('t700',['t7']),('wind',['wind']),('all',['T','rh','t7','wind','wet'])):
        A=np.stack([b]+[b*np.clip(Z[k_],-3,3) for k_ in c],1);f=np.zeros(len(y));
        for t in np.unique(W):
            tr=W!=t;lam=.1*(b[tr]**2).sum();R=np.eye(A.shape[1])*lam;t0_=np.r_[1,np.zeros(len(c))];q=np.linalg.solve(A[tr].T@A[tr]+R,A[tr].T@y[tr]+R@t0_);f[W==t]=np.clip(A[W==t]@q,0,None)
        out.append(f'  {nm:10s} MAE {(abs(f-y).sum()/abs(b-y).sum()-1)*100:+.1f}% MSE {(((f-y)**2).sum()/((b-y)**2).sum()-1)*100:+.1f}% bias {f.sum()/y.sum():.2f} coef {np.round(q,2)}')
    return '\n'.join(out)
if __name__=='__main__':
    for v in 'uv':print(tens2.job(('ncep_gfs013',f'wind_{v}_component_10m',0)))
    with ProcessPoolExecutor(3) as e:
        for r in e.map(run,(1,2,3)):print(r)
