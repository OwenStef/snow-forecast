from lib import *
import warnings;warnings.filterwarnings('ignore')
from concurrent.futures import ProcessPoolExecutor
ex=lambda m,v,l:np.load(f'X_{m}_{v}.npy',mmap_mode='r')[:,l-1]
def sh(T,c,w):return np.clip((c+w-T)/(2*w),0,1)
def ra(T,a=10,s=.55,lo=8,hi=18):return np.clip(a-s*T,lo,hi)
def wetb(T,R):
    R=np.clip(R,5,100);return T*np.arctan(.151977*np.sqrt(R+8.313659))+np.arctan(T+R)-np.arctan(R-1.676331)+.00391838*R**1.5*np.arctan(.023101*R)-4.686035
def run(l):
    ms=[];P=[];T=[]
    for m in MS:
        z=np.load(f'T_{m}.npz');p=z['P'][:,l-1]
        if np.isfinite(p).all(1).mean()>.6:ms.append(m);P.append(p);T.append(z['T'][:,l-1])
    P=np.stack(P)/25.4;T=np.stack(T);N4=[m for m in('ecmwf_ifs025','ncep_hrrr_conus','ncep_gfs013','ncep_nbm_conus') if m in ms]
    R=np.stack([ex(m,'relative_humidity_2m',l) for m in N4]);W=np.stack([ex(m,'snowfall_water_equivalent',l) for m in N4])/25.4
    T7=np.array(ex('ecmwf_ifs025','temperature_700hPa',l));T8=np.array(ex('ecmwf_ifs025','temperature_850hPa',l));NS=np.array(ex('ncep_nbm_conus','snowfall',l))
    ok=np.isfinite(P).all((0,2))&np.isfinite(T).all((0,2))&np.isfinite(R).all((0,2))&np.isfinite(W).all((0,2))&np.isfinite(T7).all(1)&np.isfinite(NS).all(1)
    out=[f'== day {l} usable {ok.mean():.2f} models {N4}; NBM snowfall sum/its swe sum {np.nansum(NS[ok])/np.nansum(W[N4.index("ncep_nbm_conus")][ok]):.2f}']
    Pm=P.mean(0);i4=[ms.index(m) for m in N4]
    def ev(name,s,y,F):
        w=wk[s];b=F['base'];uw=np.unique(w);rng=np.random.default_rng(0);ii=rng.integers(0,len(uw),(800,len(uw)));out.append(f'-- {name} n={s.sum()} wet {(y>0).sum()}')
        def sc(f):  # scale to zero bias using the other weeks
            g=f.copy()
            for t in uw:
                tr=w!=t;g[w==t]*=y[tr].sum()/f[tr].sum()
            return g
        B=sc(b)
        for n,f in F.items():
            g=sc(f);a=np.array([[abs(g-y)[w==t].sum(),abs(B-y)[w==t].sum(),((g-y)[w==t]**2).sum(),((B-y)[w==t]**2).sum()] for t in uw])[ii].sum(1);q=lambda i:np.percentile((a[:,i]/a[:,i+1]-1)*100,[5,50,95]).round(1).tolist()
            out.append(f'{n:22s} raw err {abs(f-y).sum()/y.sum():.3f} bias {f.sum()/y.sum():.2f} r {np.corrcoef(f,y)[0,1]:.3f} | unbiased err {abs(g-y).sum()/y.sum():.3f} vs base MAE% {q(0)} MSE% {q(2)}')
    for name,s,y in (('SNOTEL snow water',ok&awdb&np.isfinite(SW),SW),('gauge inches',ok&~awdb&np.isfinite(SN),SN),('gauge inches, above 4900ft',ok&~awdb&np.isfinite(SN)&(elev>1500),SN)):
        y=y[s];p=P[:,s];t=T[:,s];tc=t.mean(0);rh=R[:,s].mean(0);tw=wetb(tc,rh);inch='inch' in name
        q=(lambda T:ra(T)) if inch else (lambda T:1.)
        own=np.clip(W[:,s].sum(0)/(p[i4].sum(0)+1e-6),0,1);own=np.where(p[i4].sum(0)>1e-3,own,sh(tc,1.5,1))
        F={'base':(p*sh(t,1.5,1)*q(t)).sum(2).mean(0)}
        pm=p.mean(0)
        F['consensus T']=(pm*sh(tc,1.5,1)*q(tc)).sum(1)
        for c,h in((1.25,1.5),(1.5,2)):F[f'consT {c},{h}']=(pm*sh(tc,c,h)*q(tc)).sum(1)
        for c in(0,.5,1.):
            for h in(1,1.5):F[f'wetbulb {c},{h}']=(pm*sh(tw,c,h)*q(tc)).sum(1)
        F['own share']=(pm*own*q(tc)).sum(1);F['own+T half']=(pm*(own+sh(tc,1.5,1))/2*q(tc)).sum(1);F['own+wb half']=(pm*(own+sh(tw,.5,1))/2*q(tc)).sum(1)
        F['own+T per model T']=.5*F['base']+.5*F['own share']
        if inch:
            S_=(own+sh(tc,1.5,1))/2
            F['halfshare ratio T700']=(pm*S_*np.clip(9-.4*(T7[s]+4),6,18)).sum(1)
            F['base ratio const10']=(p*sh(t,1.5,1)*10).sum(2).mean(0)
            F['halfshare lo5 steeper']=(pm*S_*ra(tc,10,.8,5)).sum(1);F['halfshare lo5']=(pm*S_*ra(tc,10,.55,5)).sum(1)
            n=NS[s].sum(1);u=n.sum()/F['base'].sum();out.append(f'   NBM snowfall/base {u:.2f}');n=n/2.54 if u>1.7 else n
            F['NBM snowfall only']=n;F['base+NBM 25%']=.75*F['base']+.25*n;F['half+NBM 25%']=.75*F['own+T half']+.25*n
        ev(name,s,y,F)
    return '\n'.join(out)
if __name__=='__main__':
    with ProcessPoolExecutor(3) as e:
        for r in e.map(run,(1,2,3)):print(r,flush=True)
