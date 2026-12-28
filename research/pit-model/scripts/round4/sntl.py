# weak layers from SNOTEL days alone: each surface that later snow buried is a candidate, placed by the snow water above it
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
import datetime as dt; from scipy.optimize import minimize
Z=(np.arange(100)+.5)/100; EL={'PREC':'p','WTEQ':'w','TAVG':'t','SNWD':'d','TMAX':'hi','TMIN':'lo'}; cache={}
SE={s['stationTriplet']:s['elevation']*.3048 for s in json.load(open('/tmp/w/stn.json'))}
def stn(k,y):
    if k not in cache:
        f='/tmp/w/sno/'+k.replace(':','_')+'.json'; d={}
        try: J=json.load(open(f))
        except Exception: J=[]
        for e in (J[0]['data'] if J else []):
            c=EL.get(e['stationElement']['elementCode'])
            if c: d[c]={v['date'][:10]:v['value'] for v in e['values'] if v.get('value') is not None}
        cache[k]=d
    d=cache[k]; o=dt.date(y,10,1); n=214; I=[(o+dt.timedelta(i)).isoformat() for i in range(n)]; g=lambda c:np.array([d.get(c,{}).get(i,np.nan) for i in I],float)
    return {c:g(c) for c in EL.values()}
def days(p): # daily snow water in cm, temperatures in C at the pit's height, depth in cm, up to the pit's day
    n=(dt.date.fromisoformat(p['t'][:10])-dt.date(p['y'],10,1)).days; W=np.zeros(n);w=np.zeros(n);T={c:np.zeros(n) for c in('t','hi','lo','d')};V={c:np.zeros(n) for c in T}
    for km,k in p['st'][:3]:
        s=stn(k,p['y']); a=np.r_[np.nan,np.diff(s['p'])][:n]*2.54; b=np.r_[np.nan,np.diff(s['w'])][:n]*2.54; t=(s['t'][:n]-32)/1.8; g=np.where(np.isnan(t)|(t<1),np.fmax(a,b),a); g=np.clip(g,0,20); q=1/((km+1)*(1+abs(SE[k]-p['el'])/300)); ok=~np.isnan(g); W[ok]+=q*g[ok]; w[ok]+=q
        for c in T:
            x=s[c][:n]*2.54 if c=='d' else (s[c][:n]-32)/1.8-6.5*(p['el']-SE[k])/1000; ok=~np.isnan(x)&(np.abs(x)<700); T[c][ok]+=q*x[ok]; V[c][ok]+=q
    if (w>0).mean()<.9: return None
    P=np.where(w>0,W/np.maximum(w,1e-9),0); P*=np.exp(.04*(p['el']-SE[p['st'][0][1]])/100); o={'p':P}
    for c in T:
        x=np.where(V[c]>0,T[c]/np.maximum(V[c],1e-9),np.nan); i=np.where(~np.isnan(x))[0]
        if len(i)<n*.6: return None
        o[c]=np.interp(np.arange(n),i,x[i])
    return o
def cands(p,q,th=.25):
    n=len(q['p']); snow=np.where(q['t']<1.5,q['p'],0); H=p['hs']; age=n-np.arange(n)-.5
    # snow on the ground today: drop what fell before the last bare ground at the station
    bare=np.where(q['d'][:n]<3)[0]; s0=bare[-1]+1 if len(bare) else 0; s0=min(s0,n-3); lay=snow.copy(); lay[:s0]=0; tot=lay.sum()
    if tot<3: return None
    rho=.09+.24*(1-np.exp(-age/18)); h=lay/rho; h=h/h.sum(); above=np.r_[np.cumsum(h[::-1])[::-1],0]; wab=np.r_[np.cumsum(lay[::-1])[::-1],0]
    X=[];zz=[];i=s0
    wet=[k for k in range(s0,n) if lay[k]>=th]
    if not wet: return None
    prev=s0-1; col=np.cumsum(h)*1.
    for k in wet:
        dry=k-prev-1
        if prev>=s0 or True:
            a=max(prev+1,0); sp=slice(a,k) if k>a else slice(max(k-1,0),max(k,1)); t=q['t'][sp]; lo=q['lo'][sp]; hi=q['hi'][sp]; un=max(q['d'][max(k-1,0)],5)
            nxt=lay[k:k+3].sum(); z=above[k]; warm=np.maximum(hi,0).sum(); cold=np.maximum(-t,0).sum(); base=prev<s0
            X.append([np.log1p(dry),dry>=4,np.log1p(cold/10),np.log1p(cold/un),np.log1p(warm/5),lo.min()/10,(hi-lo).mean()/10,np.log(un/100),np.log1p(wab[k]),np.log1p(wab[k])**2,np.log1p(nxt),z,z*z,abs(z-.5),z>.85,base,np.log(H/100),np.log(H/100)*z,np.log1p(z*H/20),np.log1p(n-k),np.log1p(dry)*np.log1p(nxt),np.log1p(dry)*z,np.log1p(cold/un)*z,max(0,q['hi'][max(0,k-1):k].max() if k else 0)/10]); zz.append(z)
        prev=k
    X=np.array(X,float); z=np.array(zz); X=np.c_[X,X[:,0]-X[:,0].max(),X[:,3]-X[:,3].max(),X[:,10]-X[:,10].max()]; ok=z*H>=8
    return (X[ok],z[ok]) if ok.sum()>=1 else None
def build(name):
    R=[]
    for p in json.load(open(f'/tmp/w/{name}.json')):
        q=days(p); c=cands(p,q) if q else None
        if c is None: continue
        X,z=c; H=p['hs']; t=max(10,.1*H); C_=conc(p); y=np.array([any(l[0]-t/2<=a*H<=l[0]+t/2 or (l[0]-3<=a*H<=min(l[1],l[0]+15)) for l in C_) for a in z]); R.append(dict(p=p,X=X,z=z,y=y,c=C_,st=p['st'][0][1]))
    return R
def choose(z,s,H,n=2):
    t=max(10,.1*H)/H; ok=np.ones(len(z),bool); o=[]
    while ok.any() and len(o)<n: i=int(np.argmax(np.where(ok,s,-1e9))); o.append(z[i]); ok&=np.abs(z-z[i])>2*t
    return o
def smooth(z,pr,H): # chance that the layer is within the tolerance of a depth
    t=max(10,.1*H)/H; return np.array([pr[np.abs(z-a)<=t].sum() for a in z])
def ev(R,f,show=None):
    h=[];c=[];s=[]
    for r in R:
        H=r['p']['hs']; W=[(0,z*H,z*H,0) for z in f(r)]
        for x in r['c']: h.append(hit(x,W,1,H)); c.append(cover(W,1,H)); s.append(r['st'])
    if show: print(f"{show:30s} found {np.mean(h):.3f} covered {np.mean(c):.3f} gain {np.mean(h)-np.mean(c):+.3f} n{len(h)}",flush=True)
    return np.array(h,float)-np.array(c),s
def fitlist(R,l2): # which candidate is it: a softmax over one pit's candidates
    T=[r for r in R if r['y'].any()]; A=np.concatenate([r['X'] for r in T]); mu,sd=A.mean(0),A.std(0)+1e-9; A=(A-mu)/sd; n=np.array([len(r['z']) for r in T]); e=np.r_[0,np.cumsum(n)]; g=np.repeat(np.arange(len(T)),n); y=np.concatenate([r['y'] for r in T])
    def f(b):
        s=A@b; m=np.maximum.reduceat(s,e[:-1]); x=np.exp(s-m[g]); q=x/np.add.reduceat(x,e[:-1])[g]; py=np.add.reduceat(q*y,e[:-1]); po=q*y/py[g]
        return -np.log(py).mean()+l2/2*b@b, A.T@(q-po)/len(T)+l2*b
    b=minimize(f,np.zeros(A.shape[1]),jac=True,method='L-BFGS-B',options=dict(maxiter=300)).x; return lambda r:(lambda s:np.exp(s-s.max())/np.exp(s-s.max()).sum())(((r['X']-mu)/sd)@b)
if __name__=='__main__':
    A,B=build('wlearn'),build('wcheck'); print(len(A),'learn',len(B),'check; a candidate near the layer in',round(np.mean([r['y'].any() for r in B]),3))
    for a in((.5,.8),(.45,.75)): ev(B,lambda r:a,'fixed '+str(a))
    ev(B,lambda r:choose(r['z'],r['X'][:,0],r['p']['hs']),'longest dry spells (SNOTEL)')
    for l in(1e-3,1e-2,.1):
        m=fitlist(A,l); ev(B,lambda r:choose(r['z'],m(r),r['p']['hs']),f'learned {l}'); ev(B,lambda r:choose(r['z'],smooth(r['z'],m(r),r['p']['hs']),r['p']['hs']),f'learned, summed {l}')
