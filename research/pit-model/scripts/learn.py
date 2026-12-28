# Learns to read SNOWPACK's layers the way an observer writes them. Linear softmax, so the page can do it in a few lines.
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
import datetime as dt
from scipy.optimize import minimize
CL='NRXFDSCM'; N=100; SM=np.array([[sim(a,b) for b in CL] for a in CL])
def lay(q): # merged layers with the numbers the features need
    h=np.array(q['h'],float); n=len(h); H=h[-1]; b=np.concatenate([[0],h[:-1]]); hd=np.abs(np.array(q['hard'][:n],float))
    return dict(top=H-h,bot=H-b,g=[sg(x) for x in q['g'][:n]],sp=np.array(q['sp'][:n],float),gs=np.array(q['gs'][:n],float),rho=np.array(q['rho'][:n],float),hd=hd,age=np.array(q['age'][:n],float),T=np.array(q['T'][-n:],float),H=H)
def where(p,z,H):
    d=dt.date.fromisoformat(p['t'][:10]); s=(d-dt.date(p['y'],10,1)).days/100; a=np.radians(p['asp']); o=np.ones_like(z); lon=(p['lon']+112)/6; lat=(p['lat']-42)/4
    ld=np.log1p(z*H/20); lb=np.log1p((1-z)*H/20)
    return np.stack([o,z,z*z,z**3,ld,lb,o*s,z*s,o*np.cos(a),z*np.cos(a),o*np.sin(a),o*lon,z*lon,o*lat,z*lat,o*(p['el']-2800)/500],1)
def snow(L,z): # model numbers at relative depths z
    j=len(L['top'])-1-np.minimum(np.searchsorted(L['bot'][::-1],z*L['H'],side='right'),len(L['top'])-1)
    G=np.array([[g==c for c in CL] for g in L['g']],float)[j]; gs=np.log(np.maximum(L['gs'],.1)); la=np.log1p(np.maximum(L['age'],0)); n=len(j)
    up=np.array([L['hd'][i+1:i+6].max() if i+1<len(L['hd']) else 1 for i in range(len(L['hd']))]); dn=np.array([L['hd'][max(0,i-5):i].max() if i else 3 for i in range(len(L['hd']))])
    a=L['age']; m=len(a); th=L['bot']-L['top']; W=np.cumsum((L['rho']*th/100)[::-1])[::-1]/100
    gap=np.array([max(a[min(m-1,max(0,i-k))]-a[min(m-1,max(0,i+1-k))] for k in (-1,0,1)) if m>1 else 0 for i in range(m)]) # dry days before the next snow, at this layer's top or next to it
    fr=np.array([np.min(np.where(np.abs(L['top']-L['top'][i])<=5,L['hd'],9)) for i in range(m)]) # softest snow within 5 cm
    g5=np.array([np.max(np.where(np.abs(L['top']-L['top'][i])<=5,L['gs'],0)) for i in range(m)]); gm=np.array([np.min(np.where(np.abs(L['top']-L['top'][i])<=5,L['gs'],9)) for i in range(m)])
    slab=np.array([np.average(L['hd'][i+1:],weights=th[i+1:]+1e-6) if i+1<m else 1 for i in range(m)])
    ex=[np.log1p(np.maximum(gap,0)),np.log1p(W),np.log1p(W)**2,fr/3,np.log(np.maximum(g5,.1))-np.log(np.maximum(gm,.1)),slab/3,(slab-L['hd'])/3,np.log1p(np.maximum(gap,0))*gs,np.log1p(np.maximum(gap,0))*np.log1p(W)]
    f=np.stack(ex+[L['sp'],L['sp']**2,gs,gs**2,L['rho']/200,(L['rho']/200)**2,L['hd']/3,la/3,(la/3)**2,L['T']/10,up/3,dn/3,(up-L['hd'])/3,L['sp']*gs,la*gs/3],1)[j]
    return np.concatenate([G,f],1),j
Z=(np.arange(N)+.5)/N
def load(sets):
    R=[]
    for s,d in sets:
        P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
        for f in sorted(glob.glob(d+'/*.json')):
            x=json.load(open(f)); p=P[x['id']]
            if x.get('stopped') or not x['prof'].get('1') or len(x['prof']['1']['h'])<3 or x['prof']['1']['h'][-1]<10: continue
            q=x['prof']['1']; L=lay(q); S,j=snow(L,Z); W=where(p,Z,p['hs'] if 0 else L['H'])
            wk=np.zeros(N); c=conc(p)
            for l in c: wk[(Z*p['hs']>=l[0]-1)&(Z*p['hs']<=max(l[1],l[0]+p['hs']/N)+1)]=1
            R.append(dict(p=p,st=p['st'][0][1],o=np.array([CL.index(g) for g in grid(obs(p),p['hs'])]),S=S,W=W,wk=wk,c=c,L=L,j=j,q=q))
    return R
def fit(X,y,k,l2,w=None):
    mu,sd=X.mean(0),X.std(0); sd[sd<1e-6]=1; c=mu.copy(); A=(X-mu)/sd; A=np.concatenate([np.ones((len(A),1)),A],1); Y=np.eye(k)[y]; w=np.ones(len(y)) if w is None else w; n=w.sum()
    def f(t):
        B=t.reshape(A.shape[1],k); s=A@B; s-=s.max(1,keepdims=True); e=np.exp(s); e/=e.sum(1,keepdims=True); G=A.T@((e-Y)*w[:,None])/n+l2*np.r_[np.zeros((1,k)),B[1:]]
        return -(w*np.log(e[np.arange(len(y)),y]+1e-12)).sum()/n+l2/2*(B[1:]**2).sum(),G.ravel()
    B=minimize(f,np.zeros(A.shape[1]*k),jac=True,method='L-BFGS-B',options=dict(maxiter=150)).x.reshape(A.shape[1],k)
    return mu,sd,B
def prob(M,X): mu,sd,B=M; s=np.c_[np.ones(len(X)),(X-mu)/sd]@B; s-=s.max(1,keepdims=True); e=np.exp(s); return e/e.sum(1,keepdims=True)
X_={'place':lambda r:r['W'],'snow':lambda r:r['S'],'both':lambda r:np.concatenate([r['W'],r['S']],1)}
def picks(pw,H,n=2): # two depths at least a tolerance apart with most chance near them
    t=max(10,.1*H)/H; k=np.abs(Z[:,None]-Z[None])<=t; s=k@pw; ok=Z*H>=8; out=[]
    for _ in range(n):
        if not ok.any(): break
        i=int(np.argmax(np.where(ok,s,-1))); out.append(i); s=(k&~(np.abs(Z[None]-Z[i])<=t))@pw; ok&=np.abs(Z-Z[i])>t
    return out
def run(R,kind,l2=1e-3,folds=5):
    import zlib; F=np.array([zlib.crc32(r['st'].encode())%folds for r in R]); T=C.defaultdict(list)
    for f in range(folds):
        tr=[r for r,a in zip(R,F) if a!=f]; te=[r for r,a in zip(R,F) if a==f]; X=X_[kind]
        G=fit(np.concatenate([X(r) for r in tr]),np.concatenate([r['o'] for r in tr]),8,l2); tw=[r for r in tr if r['c']]
        K=fit(np.concatenate([X(r) for r in tw]),np.concatenate([r['wk'].astype(int) for r in tw]),2,l2)
        for r in te: score(r,prob(G,X(r)),prob(K,X(r))[:,1],T)
    return T
def score(r,pg,pw,T):
    c=pg.argmax(1); g=(pg@SM).argmax(1); T['match'].append(SM[c,r['o']].mean()); T['hedge'].append(SM[g,r['o']].mean()); T['exact'].append((c==r['o']).mean()); H=r['p']['hs']
    if r['c']:
        W=[(0,Z[i]*H,Z[i]*H,'F') for i in picks(pw,H)]
        for x in r['c']: T['hit'].append(hit(x,W,1,H)); T['cov'].append(cover(W,1,H)); T['st'].append(r['st'])
def raw(R):
    T=C.defaultdict(list)
    for r in R:
        g=r['S'][:,:8].argmax(1); T['match'].append(SM[g,r['o']].mean()); T['exact'].append((g==r['o']).mean()); T['hedge'].append(np.nan)
        W=weak(mod(r['q'],0)); k=r['p']['hs']/r['L']['H']
        for x in r['c']: T['hit'].append(hit(x,W,k,r['p']['hs'])); T['cov'].append(cover(W,k,r['p']['hs']))
    return T
def say(n,T): print(f"{n:16s} match {np.mean(T['match']):.3f} hedged {np.mean(T['hedge']):.3f} exact {np.mean(T['exact']):.3f} | weak found {np.mean(T['hit']):.3f} covered {np.mean(T['cov']):.3f} n{len(T['hit'])}",flush=True)
if __name__=='__main__':
    R=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); print(len(R),'pits',len({r['st'] for r in R}),'stations'); say('as it is',raw(R))
    for k in ('place','snow','both'):
        for l in ([float(sys.argv[2])] if len(sys.argv)>2 else (1e-3,1e-2,.1)):
            if len(sys.argv)<2 or k==sys.argv[1]: say(f'{k} {l}',run(R,k,l))
