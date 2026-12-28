# average the daily water of several models; temperature and snow share from one or their mean
import json,sys,os,numpy as np,datetime as dt,itertools
lg=lambda x:np.log((x+.03)/(1.03-x)); P={p['id']:p for p in json.load(open('bc/P3.json'))}
def day(m,i,y):
    f=f'sh/{m}/{i}_{y}.npz'
    if not os.path.exists(f): return None
    z=np.load(f); T,R,S=[z[k] for k in('temperature_2m','precipitation','snowfall_water_equivalent')]
    if np.isnan(R).mean()>.03: return None
    T=np.where(np.isnan(T),np.nanmean(T),T); n=len(T)//24-1; dz=(P[i]['el']-float(z['elev']))/1000; ns=np.isnan(S).mean()>.5; T,R,S=[np.nan_to_num(x[8:8+n*24]).reshape(n,24) for x in(T,R,S)]
    w=(R+.002)/(R+.002).sum(1,keepdims=True); return dict(p=R.sum(1),Tw=(T*w).sum(1)-6.5*dz,Tm=T.mean(1)-6.5*dz,s=None if ns else np.clip(S.sum(1)/np.maximum(R.sum(1),.05),0,1),dz=dz)
def share(d): return np.clip(2/(1+np.exp(1.589+.226*d['Tw']-1.018*lg(d['s'])-1.845*d['dz']))-.3,0,1)
def melt(p,fr,T,mf=.5):
    o=[];a=0
    for i in range(len(p)): a=max(0,a+p[i]*fr[i]-mf*max(0,T[i])); o.append(a)
    return np.array(o)
def pred(X,ms,ref,k=.04,wt=None,ph=None):
    d=X[ref]; fr=np.mean([share(X[m]) for m in ph or [ref]],0); T=np.mean([X[m]['Tm'] for m in ph or [ref]],0); wt=wt or [1]*len(ms)
    p=sum(w*X[m]['p']*np.exp(k*10*np.clip(X[m]['dz'],-1,1)) for m,w in zip(ms,wt))/sum(wt); return melt(p,fr,T)
if __name__=='__main__':
    Y=[int(y) for y in sys.argv[1].split(',')]; A=sys.argv[2].split(','); D=[]
    for i,p in P.items():
        for y in Y:
            ob=[((dt.date.fromisoformat(d)-dt.date(y,10,1)).days-1,v) for d,v in p['obs'].items() if d[:4]==str(y+1) and v>=100]
            if not ob: continue
            X={m:day(m,i,y) for m in A}
            if all(X.values()): D.append((X,ob,p['lon'],i,y))
    v=np.array([v for d in D for _,v in d[1]]); lo=np.array([d[2] for d in D for _ in d[1]]); print(len(D),len(v))
    def ev(n,*a,**k):
        s=np.array([o[min(j,len(o)-1)] for d in D for o in [pred(d[0],*a,**k)] for j,_ in d[1]]); e=(s-v)/v; c=lo<-121; f=lambda e:'%.1f/%.1f/%+.0f'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e)); print(f'{n:46s} all {f(e)} | coast {f(e[c])} | inland {f(e[~c])}')
    for r in range(1,len(A)+1):
        for q in itertools.combinations(A,r): ev('+'.join(x.split('_')[-1] for x in q),q,'ifs')
    snow=[m for m in A if m!='ncep_gfs013']; ev('all, phase from all',A,'ifs',ph=snow)
    if 'cmc_gem_hrdps' in A: ev('ifs+hrdps, phase from both',['ifs','cmc_gem_hrdps'],'ifs',ph=['ifs','cmc_gem_hrdps']); ev('hrdps, own phase',['cmc_gem_hrdps'],'cmc_gem_hrdps')
