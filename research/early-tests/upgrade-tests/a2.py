from lib import *
import itertools,warnings;warnings.filterwarnings('ignore')
from concurrent.futures import ProcessPoolExecutor
def sh(T,c,w):return np.clip((c+w-T)/(2*w),0,1)
def ra(T,a,s,lo,hi):return np.clip(a-s*T,lo,hi)
def L_(ld):
    D={m:np.load(f'T_{m}.npz') for m in MS};ms=[m for m in MS if np.isfinite(D[m]['P'][:,ld-1]).all(1).mean()>.6]
    P=np.stack([D[m]['P'][:,ld-1] for m in ms]);T=np.stack([D[m]['T'][:,ld-1] for m in ms])
    ok=np.isfinite(P).all((0,2))&np.isfinite(T).all((0,2));return ms,P,T,ok
BASE=(1.5,1.,10.,.55,8.,18.)
def fc(P,T,q):return (P/25.4*sh(T,*q[:2])*ra(T,*q[2:])).sum(2).mean(0)
def met(f,y):return np.abs(f-y).sum()/y.sum(),f.sum()/y.sum(),np.sqrt(((f-y)**2).mean())
def run(ld):
    ms,P,T,ok=L_(ld);out=[f'== day {ld}, models {len(ms)}']
    # 1 share on SNOTEL snow water
    s=ok&awdb&np.isfinite(SW);Ps,Ts,y,w=P[:,s]/25.4,T[:,s],SW[s],wk[s]
    grid=[(c,h) for c in(0,.5,.75,1,1.25,1.5,2) for h in(.75,1,1.5,2,3)]
    F={g:(Ps*sh(Ts,*g)).sum(2).mean(0) for g in grid};b=(1.5,1)
    Tm=Ts.mean(0);Fm={g:(Ps*sh(Tm,*g)).sum(2).mean(0) for g in grid}
    out.append(('SWE base',np.round(met(F[b],y),3),'cons T',np.round(met(Fm[b],y),3)))
    for nm,FF in(('own T',F),('cons T',Fm)):
        r=sorted(grid,key=lambda g:met(FF[g],y)[0]);out.append((nm,'best MAE',[(g,np.round(met(FF[g],y),3).tolist()) for g in r[:3]],'best rmse',[(g,np.round(met(FF[g],y),4).tolist()) for g in sorted(grid,key=lambda g:met(FF[g],y)[2])[:2]]))
    # 2 inches on gauges
    s=ok&~awdb&np.isfinite(SN);Pg,Tg,y,w=P[:,s],T[:,s],SN[s],wk[s];Tc=np.broadcast_to(Tg.mean(0),Tg.shape)
    out.append(('INCH base',s.sum(),np.round(met(fc(Pg,Tg,BASE),y),3),'cons T',np.round(met(fc(Pg,Tc,BASE),y),3)))
    G=[(c,h,a,sl,lo,18.) for c in(.5,1,1.5,2) for h in(1,2,3) for a in(8,9,10,11) for sl in(.4,.55,.8) for lo in(4.,8.)]
    fg={g:fc(Pg,Tc,g) for g in G};
    for nm,ix in(('mae',0),('rmse',2)):
        r=sorted(G,key=lambda g:met(fg[g],y)[ix]);out.append((nm,[(g,np.round(met(fg[g],y),3).tolist()) for g in r[:4]]))
    # leave-week-out choice by MAE
    f0=fc(Pg,Tg,BASE);f=np.zeros(len(y));ch=[]
    for k_ in np.unique(w):
        tr=abs(w-k_)>=1;g=min(G,key=lambda g:met(fg[g][tr],y[tr])[0]+met(fg[g][tr],y[tr])[2]/met(f0[tr],y[tr])[2]);f[w==k_]=fg[g][w==k_]
        if y[w==k_].sum()>40:ch.append((int(k_),g,round(met(f0[w==k_],y[w==k_])[0],2),round(met(f[w==k_],y[w==k_])[0],2)))
    out.append(('LOWO',np.round(met(f,y),3),ch));return '\n'.join(map(str,out))
if __name__=='__main__':
    with ProcessPoolExecutor(3) as e:
        for r in e.map(run,(1,2,4)):print(r,flush=True)
