from c1 import *
def D(l):
    ms=[];P=[]
    for m in MS:
        p=np.load(f'T_{m}.npz')['P'][:,l-1]
        if np.isfinite(p).all(1).mean()<.6:continue
        ms.append(m);P.append(p.sum(1)/25.4)
    P=np.stack(P,1);s=np.isfinite(P).all(1)&awdb&np.isfinite(PR);return ms,P[s],PR[s]
for l in(1,2,3,4):
    ms,X,y=D(l);q=ridge(X,y);q/=q.mean();print(l,{m:round(float(a),1) for m,a in zip(ms,q)})
