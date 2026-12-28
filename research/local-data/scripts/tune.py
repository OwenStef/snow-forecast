import sys
if len(sys.argv)<2: sys.argv=['x','2020']
from ev import *
import itertools
from multiprocessing import Pool
B2=[0,25,100]; TS=(0,.5,1.5); 
def swev(p,t,mf,th):
    s=0;o=0;out=np.empty(ND)
    f=p*np.clip((th+1-t)/2,0,1); m=mf*np.maximum(0,t)
    for i in range(ND): s=max(s+f[i]-m[i],0); out[i]=s
    return out
def prep(p):
    T,R,me=model(p);T=T-6.5*(p['el']-me)/1000
    km=np.hypot((la-p['lat'])*111.2,(lo-p['lon'])*111.2*np.cos(np.radians(p['lat'])));pr=None
    if p.get('prism'):
        q=json.load(open(p['prism'])); d=q['data'][off:off+ND]; pr=np.array([max(0,x[1]) if x[1] not in(None,-999) else 0 for x in d],float)*25.4; pe=q['meta']['elev']*.3048
        pr=(pr,(np.array([x[2] for x in d],float)-32)/1.8-6.5*(p['el']-pe)/1000,pe)
    return T,R,km,pr
US=[p for p in P if 'prism' in p];O=[p for p in P if 'prism' not in p]
def job(a):
    reg,kind,pars=a; Q=US if reg=='US' else O; errs={m:[] for m in B2}
    for p in Q:
        if '_z' not in p: p['_z']=prep(p)
        T,R,km,pr=p['_z']
        for m in B2:
            if kind=='A': x=(R,T)
            elif kind=='De': x=(pr[0]*np.exp(pars['pg']*(p['el']-pr[2])/100),T*(1-pars['pt'])+pr[1]*pars['pt'])
            else:
                ok=np.where(km>=m)[0]; n=ok[np.argsort(km[ok])[:pars['n']]];k=km[n]; w=1/((k+pars['k0'])*(1+abs(el[n]-p['el'])/pars['z'])); a_=(w[:,None]*np.log((CS[n]+30)/(CM[n]+30))).sum(0)/w.sum(); sh=np.exp(-k.min()/pars['L'])
                tt=T+pars['tf']*sh*np.clip((w[:,None]*np.nan_to_num(STt[n]-SMT[n])).sum(0)/w.sum(),-8,8); c=R*np.exp(sh*a_)
                if kind=='C': x=(c,tt)
                else: x=(pars['mix']*pr[0]*np.exp(pars['pg']*(p['el']-pr[2])/100)+(1-pars['mix'])*c,tt)
            s=swev(*x,pars['mf'],pars['th'])
            for d,v in p['obs'].items():
                if d in di and v>=100: errs[m].append(((s[min(di[d]-1,ND-1)]-v)/v))
            if kind in('A','De'): errs[25]=errs[100]=errs[0]
            if kind in('A','De'): break
    return a,[(round(100*np.median(np.abs(errs[m])),1),round(100*np.mean(np.minimum(1,np.abs(errs[m]))),1),round(100*np.median(errs[m]),1)) for m in B2]
G=[]
for reg in('US','AK'):
    for mf in(1,2,3):
        for th in(1,2): 
            G.append((reg,'A',dict(mf=mf,th=th)))
            if reg=='US': G+=[(reg,'De',dict(mf=mf,th=th,pg=g,pt=t)) for g in(.02,.04) for t in(0,.5)]
    for mf,th in((1,1),(2,1),(2,2)):
        for tf in(0,.5): G.append((reg,'C',dict(mf=mf,th=th,tf=tf,n=6,k0=10,z=400,L=300)))
    G+=[(reg,'C',dict(dict(mf=2,th=2,tf=0,n=6,k0=10,z=400,L=300),**c)) for c in(dict(n=3),dict(n=12),dict(k0=3),dict(k0=30),dict(z=150),dict(z=1500),dict(L=100),dict(L=1000))]
    if reg=='US': G+=[(reg,'E',dict(mf=2,th=2,tf=0,n=6,k0=10,z=400,L=300,pg=g,mix=x)) for g in(.02,.04) for x in(.5,.7)]
if __name__=='__main__':
    with Pool(4) as pool:
        for a,r in pool.imap(job,G): print(a[0],a[1],a[2],r,flush=True)
