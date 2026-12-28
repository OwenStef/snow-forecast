import sys; from joint import *; from cons import rep as rp; from scipy.optimize import nnls
RI=R[k][:,:,2]; u=(d.day.values.astype('datetime64[D]').astype(int)); y=d.y.values; a=(d.win==0).values
def fw(X,y,w):
    g=np.isfinite(X).all(1); X,y,w=X[g],y[g],np.sqrt(w[g]); v,_=nnls(np.vstack([X*w[:,None],1e5*np.ones(11)]),np.r_[y*w,1e5]); return .5*v/v.sum()+.5*W1/W1.sum()
s=np.load('/home/user/bt/out/B_time.npy') if False else None
big=((y>=6)|(d.I.values>=6))
def cand(n,z): return fw(RI[z],y[z],np.where(big[z]&(n=='V2'),5.,1.))
live=np.isfinite(RI[a]).mean(0).round(2); print('present',dict(zip([m[:8] for m in MODELS],live)))
for n in('V1','V2'):
    c=np.zeros(len(y))
    for q in range(5): te=a&(d.fold.values==q); c[te]=mix(RI[te],cand(n,a&(d.fold.values!=q)))
    w=cand(n,a); print(n,dict(zip([m[:8] for m in MODELS],(w*11).round(2)))); rp(n+' 24-25',y[a],d.I.values[a],c[a],u[a])
    if len(sys.argv)>1 and sys.argv[1]==n: rp('CHECK 25-26',y[~a],d.I.values[~a],mix(RI[~a],w),u[~a])
