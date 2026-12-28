from lib import *
import warnings;warnings.filterwarnings('ignore')
from scipy.optimize import nnls
Xs={};LD=(1,2,3,4,5)
A=[np.load(f'T_{m}.npz')['P'].sum(2)/25.4 for m in MS]
def ridge(X,y,lam):
    # nonneg weights shrunk toward equal, free total
    n=X.shape[1];s=np.sqrt(lam*(X**2).sum()/n);return nnls(np.r_[X,s*np.eye(n)],np.r_[y,s*np.ones(n)/n*(y.sum()/X.mean(1).sum())])[0]
sn=[m.replace('ncep_','').replace('dwd_','')[:9] for m in MS];print(sn)
data={}
for l in LD:
    s0=awdb&np.isfinite(PR);use=[i for i in range(11) if np.isfinite(A[i][s0,l-1]).mean()>.6];X=np.array([A[i][:,l-1] for i in use]).T;s=s0&np.isfinite(X).all(1);data[l]=(use,X[s],PR[s],wk[s],day[s],reg[s])
def rep(f,E,y):
    st=(y>=.5)|(E>=.5);r=lambda a,b:round((a/b-1)*100,1);return dict(all=r(abs(f-y).sum(),abs(E-y).sum()),storm=r(abs(f-y)[st].sum(),abs(E-y)[st].sum()),mse=r(((f-y)**2).sum(),((E-y)**2).sum()),bias=round(f.sum()/y.sum(),2),big=round(f[y>=1].sum()/y[y>=1].sum(),2))
for l in LD:
    use,X,y,w,d,r=data[l];E=X.mean(1);print('== day',l)
    for lam in (0,.03,.1,.3,1,10):
        f=np.zeros(len(y))
        for t in np.unique(w):
            tr=abs(w-t)>1;f[w==t]=X[w==t]@ridge(X[tr],y[tr],lam)
        q=ridge(X,y,lam);h=d>=D0+49;q2=ridge(X[d<D0+47],y[d<D0+47],lam)
        print(lam,'CV',rep(f,E,y),'| fwd',rep(X[h]@q2,E[h],y[h]),'| w',{sn[u]:round(float(v),2) for u,v in zip(use,q)})
    q=1.15;print('equal x1.15',rep(E*q,E,y),'x1.25',rep(E*1.25,E,y))
    f=np.zeros(len(y))
    for t in np.unique(w):
        tr=abs(w-t)>1;f[w==t]=X[w==t]@ridge(X[tr],y[tr],.1)
    print('  by region storm/mse:',{g:(rep(f[r==g],E[r==g],y[r==g])['storm'],rep(f[r==g],E[r==g],y[r==g])['mse'],rep(E[r==g],E[r==g],y[r==g])['bias'],rep(f[r==g],E[r==g],y[r==g])['bias']) for g in np.unique(r)})
