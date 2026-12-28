import sys;sys.path.insert(0,'/tmp/w/py')
from str_ import *
import csv
from sklearn.ensemble import HistGradientBoostingClassifier as GB
def load(s,pre='cx'):
    W={o['id']:o for o in json.load(open(f'/tmp/w/{pre}-{s}.json'))}; return W
A,V=get('tw'),get('tv')
for s,R in(('tw',A),('tv',V)):
    W=load(s)
    for r in R:
        o=W[r['p']['id']]; r['W']=np.array([a['wx'] for a in o['c']]); assert len(r['W'])==len(r['z'])
# ---- stage 1b: what observers flag, from thousands of other real pits (winters to 2020-21 start, none of ours, none locked)
lock=set(map(str,json.load(open('/mnt/project-files/local-data/elsewhere/locked-round2.json'))))|set(json.load(open('/mnt/project-files/pit-model/locked-round3.json'))['pits'])
mine={r['p']['id'] for r in A+V}
def num(x):
    try:return float(x)
    except: return None
GS=.8
def feats(top,bot,cl,hd,gs,H): # arrays from the surface down -> one row per layer
    n=len(top);R=[]
    th=np.array(bot)-np.array(top);hd=np.array(hd,float);g=np.array(gs,float);cs=np.cumsum(th*hd)
    for i in range(1,n):
        up=cs[i-1]/max(1,sum(th[:i])); R.append([top[i]/H,np.log(top[i]+1),np.log(H),hd[i],hd[i-1]-hd[i],(hd[i+1]-hd[i]) if i+1<n else 0,up-hd[i],np.log(max(.1,g[i])),np.log(max(.1,g[i])/max(.1,g[i-1])),cl[i]=='F',cl[i]=='D',cl[i]=='S',cl[i]=='X',cl[i-1]=='C',i+1<n and cl[i+1]=='C',np.log(th[i]+.5)])
    return R
Xo=[];yo=[];go=0;c=0
for p in json.load(open('/tmp/w/pits.json')):
    if not p['t'] or p['id'] in mine or p['id'] in lock: continue
    y=int(p['t'][:4])-(p['t'][5:7]<'09')
    if y>2020: continue
    L=[dict(d=num(l['d']),h=num(l['h']),g=l['g'],hd=l.get('hd') or l.get('ht'),hb=l.get('hb'),gs=num(l.get('gs')),loc=l.get('loc')=='true') for l in p['L'] if num(l.get('h')) and num(l.get('d')) is not None and l.get('g')]
    if len(L)<4: continue
    q=dict(X=p['X'],L=L); k=conc(q)
    if not k: continue
    O=obs(q); hd=[o[3] for o in O]
    if np.isnan(hd).any() or not all(h==h for h in hd): continue
    H=max(o[1] for o in O)
    if H<30: continue
    F=feats([o[0] for o in O],[o[1] for o in O],[o[2] for o in O],hd,[l['gs'] or GS for l in L],H); S={(a[0],a[1]) for a in k}
    Xo+=F; yo+=[(o[0],o[1]) in S for o in O[1:]]; c+=1
print('other real pits',c,'layers',len(yo),'flagged %.3f'%np.mean(yo),flush=True)
gb=GB(max_iter=200,learning_rate=.06,max_leaf_nodes=15,l2_regularization=1,random_state=0).fit(np.array(Xo,float),np.array(yo))
def flag(R,s):
    for r in R:
        x=json.load(open(f"/tmp/w/r8/{s}/{r['p']['id']}.json"))['prof']['1']; M=merge(mod(x,1)); H=M[-1][1]
        P=gb.predict_proba(np.array(feats([m[0] for m in M],[m[1] for m in M],[m[2] for m in M],[m[3] for m in M],[m[4] for m in M],H),float))[:,1] if len(M)>1 else np.array([0.])
        t=np.array([m[0] for m in M[1:]] or [0]); at=r['z']*r['Hm']; v=np.array([max([q for q,d in zip(P,t) if abs(d-a)<=6] or [0]) for a in at]); r['X']=np.c_[r['X'],np.log((v+.02)/(1.02-v))]
        r['fl']=t[np.argmax(P*(t>=8))]/H
flag(A,'tw');flag(V,'tv'); FL=19
def al(R): return np.mean([max(hit(x,[(0,r['fl']*r['hs'],r['fl']*r['hs'],0)],1,r['hs']) for x in r['c']) for r in R])
print('that model alone, first pick: tuning %.3f others %.3f'%(al(A),al(V)),flush=True)
M=[8,9,10,12,14]; k5=np.array([zlib.crc32(r['st'].encode())%5 for r in A]); yr=np.array([r['p']['y'] for r in A])
folds=[(k5!=f,k5==f) for f in range(5)]
def ev(nm,fitpred):
    S=[None]*len(A)
    for a,b in folds:
        P=fitpred([r for r,k in zip(A,a) if k],[r for r,k in zip(A,b) if k])
        for i,s in zip(np.where(b)[0],P): S[i]=s
    T=fitpred(A,V); a,v=first(A,S),first(V,T); global a0,v0
    if nm=='new mix': a0,v0=a,v
    d=np.r_[a-a0,v-v0]; print(f'{nm:34s} tuning {a.mean():.3f} later winters {v.mean():.3f} | three {first(A,S,3).mean():.3f} {first(V,T,3).mean():.3f} | vs new mix {d.mean():+.3f}±{1.96*d.std()/len(d)**.5:.3f}',flush=True)
def lin(c,l=.03): return lambda T,E:[np.c_[r['s'],r['X'][:,c]]@w for w in[fit(T,c,l)] for r in E]
# ---- small network: weather (32) -> hidden, with snow numbers, listwise; optional stage 1a start from simulated snow
def adam(P,grad,n,lr):
    m=[0*p for p in P];v=[0*p for p in P]
    for t in range(1,n+1):
        G=grad(P,t)
        for i,g in enumerate(G): m[i]=.9*m[i]+.1*g;v[i]=.99*v[i]+.01*g*g;P[i]=P[i]-lr*(m[i]/(1-.9**t))/(np.sqrt(v[i]/(1-.99**t))+1e-8)
    return P
sim={}
for s in('tw','tv'):
    for pre in('cx','cx0'):
        for i,o in load(s,pre).items():
            if o['c']: sim[pre,i]=(np.array([a['wx'] for a in o['c']]),np.array([a['x'] for a in o['c']]))
stn={p['id']:(p['st'][0][1],p['y']) for s in('tw','tv') for p in json.load(open(f'/tmp/w/{s}.json'))}
def pre(T,E,h,rng):
    out={(r['st'],r['p']['y']) for r in E}|{('S',r['st']) for r in E}; use=[v for (q,i),v in sim.items() if ('S',stn[i][0]) not in out or E is V and stn[i][1]<=2020]
    X=np.concatenate([a for a,_ in use]);Y=np.concatenate([b for _,b in use]);mu,sd=X.mean(0),X.std(0)+1e-6;X=(X-mu)/sd;Y=np.clip((Y-Y.mean(0))/(Y.std(0)+1e-6),-4,4)
    P=[rng.normal(0,.2,(X.shape[1],h)),np.zeros(h),rng.normal(0,.1,(h,Y.shape[1])),np.zeros(Y.shape[1])]
    def g(P,t):
        j=rng.integers(0,len(X),512);x=X[j];H=np.tanh(x@P[0]+P[1]);e=(H@P[2]+P[3]-Y[j])/512;b=(e@P[2].T)*(1-H*H);return[x.T@b+1e-5*P[0],b.sum(0),H.T@e,e.sum(0)]
    P=adam(P,g,3000,.004);H=np.tanh(X@P[0]+P[1]);r2=1-((H@P[2]+P[3]-Y)**2).mean()/(Y**2).mean(); return P[0],P[1],mu,sd,r2
def net(pretrain,cols,h=24,n=300,lr=.004,l2=3e-3,soft3=False):
    def f(T,E):
        T=[r for r in T if r['y'].any()];out=0
        for seed in range(3):
            rng=np.random.default_rng(seed);W0,b0,mu,sd,r2=pre(T,E,h,rng)
            if not pretrain: W0,b0=rng.normal(0,.2,W0.shape),np.zeros(h)
            c=np.concatenate([np.c_[r['s'],r['X'][:,cols]] for r in T]);cm,cs=c.mean(0),c.std(0)+1e-6
            Z=np.concatenate([(r['W']-mu)/sd for r in T]);Cc=(c-cm)/cs;nn=np.array([len(r['z']) for r in T]);e=np.r_[0,np.cumsum(nn)][:-1];G=np.repeat(np.arange(len(T)),nn);y=np.concatenate([r['y'] for r in T])
            base=fit(T,cols,.03)*cs
            def g(P,t):
                H=np.tanh(Z@P[0]+P[1]);s=H@P[2]+Cc@P[3];m=np.maximum.reduceat(s,e);x=np.exp(s-m[G]);q=x/np.add.reduceat(x,e)[G];py=np.add.reduceat(q*y,e);d=(q-q*y/py[G])/len(T);b=d[:,None]*P[2][None]*(1-H*H)
                return[Z.T@b+l2*(P[0]-W0),b.sum(0)+l2*(P[1]-b0),H.T@d+l2*P[2],Cc.T@d+l2*(P[3]-base)]
            P=adam([W0.copy(),b0.copy(),np.zeros(h)+rng.normal(0,.01,h),base.copy()],g,n,lr)
            out=[(o if seed else 0)+np.tanh((r['W']-mu)/sd@P[0]+P[1])@P[2]+((np.c_[r['s'],r['X'][:,cols]]-cm)/cs)@P[3] for r,o in zip(E,out if seed else E)]
        return out
    return f
ev('new mix',lin(M)); ev('what observers flag alone+weather',lin([FL])); ev('new mix + what observers flag',lin(M+[FL])); ev('  same, heavier penalty',lin(M+[FL],.3))
for n in(100,300): ev(f'network from scratch, {n} steps',net(False,M,n=n)); ev(f'network pretrained on simulated, {n}',net(True,M,n=n))
ev('all three stages',net(True,M+[FL],n=100))
print('how much of SNOWPACK the first stage explains: %.2f'%pre(A,V,24,np.random.default_rng(0))[4])
