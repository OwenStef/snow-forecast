import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *; import zlib
NM='gap soft dgs dhard ssi sk38 sn38 tau rc sph gs slabrho rho/gs persist eps dslab stress rfl rf'.split()
def get(s):
    P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}; R=[]
    for o in json.load(open(f'/tmp/w/cand-{s}.json')):
        p=P[o['id']]; c=conc(p)
        if not c or not o['c']: continue
        H=p['hs'];z=np.array([a['at']/o['H'] for a in o['c']]); t=max(10,.1*H); y=np.array([any(l[0]-t/2<=a*H<=l[0]+t/2 or (l[0]-3<=a*H<=min(l[1],l[0]+15)) for l in c) for a in z])
        R.append(dict(p=p,hs=H,Hm=o['H'],st=p['st'][0][1],c=c,z=z,y=y,s=np.array([a['s'] for a in o['c']]),X=np.array([a['x'] for a in o['c']],float)))
    return R
def pick(r,s,n=3): # as the page does
    z=r['z'];t=max(10,.1*r['Hm'])/r['Hm']; s=np.exp(s-s.max()); s=np.clip(1-np.abs(z[:,None]-z[None])/(.75*t),0,1)@s; o=[]
    for g in(2*t,t):
        for i in np.argsort(-s,kind='stable'):
            if len(o)<n and all(abs(z[i]-b)>g for b in o): o.append(z[i])
    return o
def first(R,S,k=1): return np.array([max(hit(x,[(0,w*r['hs'],w*r['hs'],0)],1,r['hs']) for x in r['c'] for w in pick(r,s,3)[:k]) for r,s in zip(R,S)],float)
def fit(R,c,l): # base score s fixed as an offset with its own weight, plus columns c
    T=[r for r in R if r['y'].any()]; A=np.concatenate([np.c_[r['s'],r['X'][:,c]] for r in T]); mu,sd=A.mean(0),A.std(0)+1e-9; A=(A-mu)/sd; n=np.array([len(r['z']) for r in T]); e=np.r_[0,np.cumsum(n)]; g=np.repeat(np.arange(len(T)),n); y=np.concatenate([r['y'] for r in T]); b0=np.r_[sd[0],np.zeros(len(c))]
    def f(b):
        s=A@b;m=np.maximum.reduceat(s,e[:-1]);x=np.exp(s-m[g]);q=x/np.add.reduceat(x,e[:-1])[g];py=np.add.reduceat(q*y,e[:-1]);po=q*y/py[g];return -np.log(py).mean()+l/2*((b-b0)@(b-b0)),A.T@(q-po)/len(T)+l*(b-b0)
    b=minimize(f,b0,jac=True,method='L-BFGS-B').x; return b/sd
if __name__=='__main__':
    A,V=get('tw'),get('tv'); print(len(A),len(V)); now=lambda r:r['s']+.3*r['X'][:,0]-.18*r['X'][:,1]
    k5=np.array([zlib.crc32(r['st'].encode())%5 for r in A]); a0,v0=first(A,[now(r) for r in A]),first(V,[now(r) for r in V]); print('page now   tuning %.3f  others %.3f three %.3f'%(a0.mean(),v0.mean(),first(V,[now(r) for r in V],3).mean()), 'weather only %.3f %.3f'%(first(A,[r['s'] for r in A]).mean(),first(V,[r['s'] for r in V]).mean()))
    sets=dict(page=[0,1],**{n:[0,1,i] for i,n in enumerate(NM) if i>1},mayer=[8,9,10,12,14],all=list(range(17)),allrf=list(range(18)),strength=[0,1,4,7,8])
    for nm,c in sets.items():
        for l in((.03,.3) if len(c)>4 else (.03,)):
            S=[None]*len(A)
            for f in range(5):
                w=fit([r for r,k in zip(A,k5) if k!=f],c,l)
                for i,r in enumerate(A):
                    if k5[i]==f: S[i]=np.c_[r['s'],r['X'][:,c]]@w
            w=fit(A,c,l); T=[np.c_[r['s'],r['X'][:,c]]@w for r in V]; a,v=first(A,S),first(V,T); d=np.r_[a-a0,v-v0]
            print(f'{nm:10s} {l} tuning {a.mean():.3f} others {v.mean():.3f} three {first(V,T,3).mean():.3f} | together vs now {d.mean():+.3f}±{1.96*d.std()/len(d)**.5:.3f} |',' '.join(f'{x:.2f}' for x in w) if len(c)<6 else '')
