from score import *
from scipy.optimize import nnls
D=load('PR');DS=load('SW'); w=np.isin(reg,WEST); sn=S.src.values[o.k.values]=='awdb'
blk=(day-day.min())//7
rng=np.random.default_rng(0)
def boot(f1,f2,y,b,n=1000):
    u=np.unique(b); A=np.array([[np.abs(f1[b==i]-y[b==i]).sum(),np.abs(f2[b==i]-y[b==i]).sum(),y[b==i].sum()] for i in u])
    s=A[rng.integers(0,len(u),(n,len(u)))].sum(1); d=(s[:,0]-s[:,1])/s[:,1]*100; return np.percentile(d,[5,95]).round(1)
for nm,DD,yc in (('precip',D,'PRCP'),('snow water',DS,'WTEQ')):
  y0=o[yc].values; print('==',nm)
  for L in range(7):
    sel=w&sn; ms=[m for m in avail(DD,L,sel&np.isfinite(y0)) if m!='nws']; i=sample(DD,y0,sel,L,ms)
    X=np.array([DD[m][i,L] for m in ms]).T;y=y0[i];b=blk[i];r=reg[i]
    F={'equal':X.mean(1),'median':np.median(X,1)}
    for k in ('invmse','nnls','scaled','top5','nnls_reg','inv_reg','no_worst2'): F[k]=np.zeros(len(y))
    W=[]
    for t in np.unique(b):
        te=b==t;tr=(b<t-1)|(b>t+1)
        e=((X[tr]-y[tr,None])**2).mean(0); wi=1/e; wi/=wi.sum(); F['invmse'][te]=X[te]@wi
        c=nnls(X[tr],y[tr])[0]; W.append(c/c.sum()); cs=c/c.sum(); F['nnls'][te]=X[te]@cs
        q=np.argsort(np.abs(X[tr]-y[tr,None]).mean(0)); F['top5'][te]=X[te][:,q[:5]].mean(1); F['no_worst2'][te]=X[te][:,q[:-2]].mean(1)
        s=y[tr].sum()/X[tr].mean(1).sum(); F['scaled'][te]=X[te].mean(1)*s
        for g in WEST:
            a=tr&(r==g);z=te&(r==g)
            if z.any():
                c=nnls(X[a],y[a])[0]; F['nnls_reg'][z]=X[z]@(c/c.sum()); v=1/((X[a]-y[a,None])**2).mean(0); F['inv_reg'][z]=X[z]@(v/v.sum())
    F['ECMWF']=X[:,ms.index('ecmwf_ifs025')]; F['ECMWF+AI']=(X[:,0]+X[:,1])/2; 
    print('day',L+1,len(y),{k:(round(stats(f,y)['err'],3),round(stats(f,y)['r'],2),round(float(np.sqrt(((f-y)**2).mean())),2)) for k,f in F.items()})
    print('   vs equal %MAE 90%CI', {k:list(map(float,boot(F[k],F['equal'],y,b))) for k in('nnls','invmse','ECMWF','ECMWF+AI','no_worst2')}, 'w',{N[m]:round(float(v),2) for m,v in zip(ms,np.mean(W,0))})
