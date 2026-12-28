# order of the old surfaces outside the western US: page's weights, fresh fits, and fits pulled toward the page's, judged on squares left out
import sys,json,zlib,numpy as np,collections as C,re; sys.path.insert(0,'/mnt/project-files/pit-model/scripts')
from score import obs,conc
from scipy.optimize import minimize
P={}; [P.update({p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}) for s in('edev','edev2','edev3')]
W0=np.array(eval(re.search(r'WEIGHTS = (\[.*?\])',open('/tmp/w/b6/public/pit/surfaces.mjs').read()).group(1)))
REG=['BC coast','Scandinavia','Alps etc','South','Alaska','Iceland','BC interior','Rockies','Other']
def load(fs):
    R=[]
    for f in fs:
        for r in json.load(open(f)):
            p=P.get(r['id']); 
            if not p or not r['c']: continue
            c=conc(p)
            if not c: continue
            k=p['hs']/r['H']; at=np.array([s['at'] for s in r['c']])*k; tol=max(10,.1*p['hs'])
            H=np.array([[a+tol>=l[0] and a-tol<=l[1] for l in c] for a in at]); z=at/p['hs']
            X=np.array([s['x'] for s in r['c']]); gg=np.array([[int(v in s['g']) for v in(4,5,6,7,8,9,3)] for s in r['c']],float)
            e=np.c_[[s['gap'] for s in r['c']],[s['soft'] for s in r['c']]]
            R.append(dict(p=p,X=X,e=e,g=gg,z=z,at=at,H=H,c=c,W=np.array(r['W'])*k,tol=tol,reg=p['reg']))
    return R
def hits(r,a): return [a+r['tol']>=l[0] and a-r['tol']<=l[1] for l in r['c']]
def ev(n,R,first,show=True):
    H=[hits(r,a) for r,a in zip(R,first)]; pit=np.array([any(h) for h in H],float); con=np.array([np.mean(h) for h in H]); reg=np.array([r['reg'] for r in R])
    print(n.ljust(26),'all %.3f/%.3f'%(pit.mean(),np.concatenate(H).mean()),' '.join('%s %.2f/%.2f'%(g[:8],pit[reg==g].mean(),np.concatenate([h for h,q in zip(H,reg) if q==g]).mean()) for g in REG if (reg==g).sum()>9)); return pit
def feat(r,mode):
    b=[r['X'],r['e']]
    if 'g' in mode: b.append(r['g'])
    if 'r' in mode: # region's own slope on depth and age
        z=r['z'][:,None]; q=np.c_[z,z*z,r['X'][:,[0,8]]]
        for g in REG[:4]: b.append(q*(r['reg']==g))
    return np.concatenate(b,1)
def fit(R,F,l2,prior):
    S=np.concatenate(F).std(0)+1e-6; w0=prior*S
    A=[f/S for f in F]; y=[r['H'].any(1) for r in R]; keep=[i for i in range(len(R)) if y[i].any() and not y[i].all()]
    X=np.concatenate([A[i] for i in keep]); Y=np.concatenate([y[i] for i in keep]); ix=np.repeat(np.arange(len(keep)),[len(y[i]) for i in keep]); n=len(keep); st=np.flatnonzero(np.r_[True,ix[1:]!=ix[:-1]])
    def f(w):
        s=X@w; m=np.maximum.reduceat(s,st)[ix]; e=np.exp(s-m); d=np.add.reduceat(e,st); q=e/d[ix]; h=np.add.reduceat(q*Y,st)+1e-9; t=q*Y/h[ix]
        return -np.log(h).mean()+l2/2*((w-w0)**2).sum(), X.T@(q-t)/n+l2*(w-w0)
    return minimize(f,w0,jac=True,method='L-BFGS-B',options=dict(maxiter=400)).x/S
if __name__=='__main__':
    R=load(sys.argv[1:]); print(len(R),C.Counter(r['reg'] for r in R)); fo=np.array([zlib.crc32((r['p']['cell']+'w').encode())%6 for r in R])
    for z in(.4,.5,.6,.7): ev(f'{int(z*100)}% down',R,[z*r['p']['hs'] for r in R])
    ev('page',R,[r['W'][0] if len(r['W']) else .6*r['p']['hs'] for r in R]); ev('any surface could hit',R,[r['at'][np.argmax(r['H'].any(1))] for r in R])
    pri=np.r_[W0,.3,-.18]
    for mode,use in(('',1),('',0),('g',1),('r',1),('gr',1),('gr',0)):
        for l2 in(.003,.01,.03,.1):
            F=[feat(r,mode) for r in R]; pr=np.r_[pri,np.zeros(F[0].shape[1]-len(pri))]*use; out=[None]*len(R)
            for f in range(6):
                tr=[i for i in range(len(R)) if fo[i]!=f]; w=fit([R[i] for i in tr],[F[i] for i in tr],l2,pr)
                for i in np.flatnonzero(fo==f): out[i]=R[i]['at'][np.argmax(F[i]@w)]
            ev(f'fit {mode or "plain"} {"pull" if use else "zero"} {l2}',R,out)
