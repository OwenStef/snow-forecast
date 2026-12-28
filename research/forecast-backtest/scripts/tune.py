# choose one candidate per area on tuning data only: winter 2024-25 first hours, and as-issued forecasts before November 23
from lib import *
from scipy.optimize import minimize
from concurrent.futures import ProcessPoolExecutor as P
import json,sys
CUT=pd.Timestamp('2026-11-22')
def load(g):
    A=pd.read_parquet('out/oA.parquet'); RA=np.load('out/RA.npy',mmap_mode='r'); B=pd.read_parquet('out/oB.parquet'); RB=np.load('out/RB.npy',mmap_mode='r')
    ka=np.where((p.g.values[A.i]==g)&(A.start<CUT)&A.water.notna())[0]; kb=np.where((p.g.values[B.i]==g)&(B.start>='2024-11-01')&(B.start<'2025-05-01')&B.water.notna())[0]
    r=np.random.default_rng(1); ka=np.sort(r.permutation(ka)[:25000]); kb=np.sort(r.permutation(kb)[:40000])
    a,b=A.iloc[ka],B.iloc[kb]; return np.asarray(RA[ka][:,:4,:,0]),a.water.values,a.start.dt.floor('D').values,np.asarray(RB[kb][:,:,0]),b.water.values,b.start.dt.floor('D').values
mae=lambda f,y:np.nanmean(abs(f-y)) if len(y) else np.nan
def sets(ld,which,sa,sb): # (R,y) pairs that count equally
    RA,ya,_,RB,yb,_=ld; o=[]
    if which==1: o=[(RA[sa][:,0],ya[sa])]
    else: o=[(RA[sa][:,1:4].transpose(0,2,1).reshape(-1,11) if 0 else np.concatenate([RA[sa][:,L] for L in (1,2,3)]),np.tile(ya[sa],3))]
    o.append((RB[sb],yb[sb])); return [(R,y) for R,y in o if len(y)>300]
def fit(ss,lam=.003):
    use=np.zeros(11,bool)
    for R,_ in ss: use|=np.isfinite(R).mean(0)>.02
    pre=[(np.where(np.isfinite(R),R,0).astype('f8'),np.isfinite(R).astype('f8'),y,np.nanmean(abs(mix(R,EQ)-y))) for R,y in ss]
    def f(th):
        w=np.where(use,np.exp(th),0); L=0; g=np.zeros(11)
        for R,F,y,m0 in pre:
            s=F@w; s=np.where(s>0,s,np.nan); q=(R@w)/s; e=q-y; h=np.sqrt(e*e+.01); ok=np.isfinite(h); L+=h[ok].mean()/m0; d=(e/h/s)[ok]; g+=((R[ok]-q[ok,None]*F[ok])*d[:,None]).mean(0)*w/m0
        return L+lam*(th**2).sum()*len(pre),g+2*lam*th*len(pre)
    r=minimize(f,np.zeros(11),jac=True,method='L-BFGS-B',bounds=[(-3,1.6)]*11); w=np.where(use,np.exp(r.x),0); return w/w[use].mean()
def drop2(ss):
    m=np.zeros(11); 
    for R,y in ss: m+=np.nan_to_num(np.array([np.nanmean(abs(R[:,k]-y))/np.nanmean(abs(mix(R,EQ)-y)[np.isfinite(R[:,k])]) if np.isfinite(R[:,k]).sum()>300 else np.nan for k in range(11)]),nan=-9)
    w=np.ones(11); w[np.argsort(-m)[:2]]=0; return w
def scale(ss,w): # one factor, chosen on the grid by the average miss
    ks=np.arange(.6,1.41,.05); return ks[np.argmin([sum(mae(k*mix(R,w),y)/mae(mix(R,w),y) for R,y in ss) for k in ks])]
def cand(ss,which): 
    c={'equal':(EQ,1.),'western':(W1 if which==1 else W2,1.),'fitted':(fit(ss),1.),'drop2':(drop2(ss),1.)}
    for n in ('equal','fitted'): c[n+'+scale']=(c[n][0],float(scale(ss,c[n][0])))
    return c
def run(g):
    ld=load(g); res={}
    da,db=ld[2],ld[5]; blk=lambda d:((d-np.datetime64('2024-01-01'))/np.timedelta64(10,'D')).astype(int)
    for which in (1,2):
        sc={}
        for f in range(5):
            ta,tb=blk(da)%5!=f,blk(db)%5!=f; c=cand(sets(ld,which,ta,tb),which); te=sets(ld,which,~ta,~tb)
            for n,(w,k) in c.items(): sc.setdefault(n,[]).append(np.mean([mae(k*mix(R,w),y)/mae(mix(R,EQ),y) for R,y in te]))
        full=cand(sets(ld,which,np.ones(len(da),bool),np.ones(len(db),bool)),which); res[which]=dict(cv={n:round((np.mean(v)-1)*100,2) for n,v in sc.items()},w={n:(np.round(w,2).tolist(),round(k,2)) for n,(w,k) in full.items()},n=(len(da),len(db)))
    return g,res
if __name__=='__main__':
    gs=sys.argv[1:] or ['west','alaska','canada-bc','canada-alberta','canada-east','northeast','midwest','mid-atlantic','japan','alps','spain','scandinavia']
    out={}
    with P(4) as ex:
        for g,r in ex.map(run,gs): out[g]=r; print('\n',g,'rows',r[1]['n']); [print('  day 1' if k==1 else '  days 2-4',r[k]['cv'],'\n     fitted',dict(zip([m.split('_')[0]+('ai' if 'aifs' in m else '')+(m.split('_')[1] if 'ncep' in m else '') for m in MODELS],r[k]['w']['fitted'][0])),'scale',r[k]['w']['equal+scale'][1],r[k]['w']['fitted+scale'][1]) for k in (1,2)]
    json.dump(out,open('out/tune.json','w'))
