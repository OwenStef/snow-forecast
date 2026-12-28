import sys;sys.path.insert(0,'/tmp/w/py')
from str_ import *
A,V=get('tw'),get('tv');c=[8,9,10,12,14]
def fit3(R,c,l):
    T=[r for r in R if r['y'].any()];X=np.concatenate([np.c_[r['s'],r['X'][:,c]] for r in T]);mu,sd=X.mean(0),X.std(0)+1e-9;X=(X-mu)/sd;n=np.array([len(r['z']) for r in T]);e=np.r_[0,np.cumsum(n)][:-1];g=np.repeat(np.arange(len(T)),n);y=np.concatenate([r['y'] for r in T]);b0=np.r_[sd[0],np.zeros(len(c))]
    def f(b):
        s=X@b;m=np.maximum.reduceat(s,e);x=np.exp(s-m[g]);q=x/np.add.reduceat(x,e)[g];p=np.clip(np.add.reduceat(q*y,e),1e-9,1-1e-9);k=1-(1-p)**3;w=3*(1-p)**2/k*p
        return -np.log(k).mean()+l/2*((b-b0)@(b-b0)),X.T@(w[g]*(q-q*y/p[g]))/len(T)+l*(b-b0)
    return minimize(f,b0,jac=True,method='L-BFGS-B').x/sd
sc=lambda R,w:[np.c_[r['s'],r['X'][:,c]]@w for r in R]
B=A+V; k=np.array([zlib.crc32(r['st'].encode())%5 for r in B]);late=np.array([r['p']['y']>=2021 for r in B])
now=[r['s']+.3*r['X'][:,0]-.18*r['X'][:,1] for r in B]
# rotate: hold out one station group in one half of the winters; learn from other stations in all winters and leave the held winters of all stations out too
def rot(F):
    S=[None]*len(B)
    for f in range(5):
        for L in(0,1):
            te=(k==f)&(late==L);w=F([r for r,a in zip(B,(k!=f)&(late!=L)) if a])
            for i in np.where(te)[0]:S[i]=sc([B[i]],w)[0]
    return S
d=lambda S,n=3:first(B,S,n)
n1,n3=d(now,1),d(now)
for nm,F in(('mix',lambda R:fit(R,c,.03)),('mix, graded on three',lambda R:fit3(R,c,.03)),('mix, .1',lambda R:fit(R,c,.1))):
    S=rot(F);a,b=d(S,1),d(S);print(f'{nm:22s} first {n1.mean():.3f}->{a.mean():.3f} ±{1.96*(a-n1).std()/len(a)**.5:.3f} three {n3.mean():.3f}->{b.mean():.3f} ±{1.96*(b-n3).std()/len(a)**.5:.3f}')
s=np.array([r['p']['asp'] in(135,180,225) for r in B]);a=d(rot(lambda R:fit(R,c,.03)),1);print('south',s.sum(),n1[s].mean(),a[s].mean())
print('all pits',np.round(fit(B,c,.03),4),'A',np.round(fit(A,c,.03),4),'V',np.round(fit(V,c,.03),4))
print('---')
for nm,cc in(('five',[8,9,10,12,14]),('no deformation',[8,9,10,12]),('rc gs slab',[8,10,12]),('gs slab sph',[9,10,12]),('gs slab',[10,12]),('four+hard',[1,8,9,10,12])):
    c=cc;S=rot(lambda R:fit(R,c,.03));a,b=d(S,1),d(S);print(f'{nm:16s} first {a.mean():.3f} three {b.mean():.3f}',np.round(fit(B,c,.03),4))
