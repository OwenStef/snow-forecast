import sys; sys.path.insert(0,'/tmp/w/py'); from prof import *; import zlib
R=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); s=np.array([135<=r['p']['asp']<=270 for r in R]).astype(float); B=lambda r:np.concatenate([r['W'],r['S']],1)
def cv(n,w,l,drop=False):
    a=[]
    for f in range(5):
        i=[k for k in range(len(R)) if F[k]!=f]; X=np.concatenate([B(R[k]) for k in i]); 
        if drop: X=X.copy(); X[:,8:11]=0
        G=fit(X,np.concatenate([R[k]['o'] for k in i]),8,l,np.concatenate([np.full(N,1. if s[k] else w) for k in i]))
        for k in range(len(R)):
            if F[k]==f and s[k]:
                r=R[k]; r2=r if not drop else {**r}; P=layered(r2,G)
                m=lst(r['L'],classes(P,r['L'],.07)); g=grid(m,m[-1][1]); a.append(np.mean([sim(CL[u],v) for u,v in zip(r['o'],g)]))
    print(n,round(float(np.mean(a)),3),flush=True)
cv('one reading for all',1,1e-2); cv('others count .3',.3,1e-2); cv('others count .1',.1,1e-2); cv('south and west alone',1e-6,3e-2)
