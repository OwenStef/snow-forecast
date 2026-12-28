from pal import *
a=data(); a=a[a.real]; a=a.replace({'lift':{'Tram':'Aerial Tram'}}); b=a[a.lift.str.startswith('Base to Base')].copy(); b['lift']='Base to Base Gondola'; b=b.groupby(['lift','day']).agg(y=('y','max'),x=('x','first'),wk=('wk','first'),win=('win','first')).reset_index()
from scipy.optimize import minimize_scalar
K,T=.355,.759; f=lambda m,x:T*sg(K*(x-m)); fm=lambda q:minimize_scalar(lambda m:ll(q.y.values,f(m,q.x.values)).sum(),bounds=(10,60),method='bounded').x
for l,q in (('Aerial Tram',a[a.lift=='Aerial Tram']),('Base to Base Gondola',b)):
    n=q[q.win<2026].reset_index(drop=True); d=q[q.win==2026]; F=folds(n.wk.values); p=np.zeros(len(n)); u=np.zeros(len(n))
    for k in np.unique(F): t=F!=k; p[~t]=f(fm(n[t]),n.x[~t]); u[~t]=n.y[t].mean()
    y=n.y.values; m=fm(n); e=f(m,d.x.values); r=n.y.mean()
    print(l,'days',len(n),'held',y.sum(),'sum',round(p.sum(),1),'beats usual',boot((u-y)**2-(p-y)**2,n.wk.values),'| Dec',len(d),d.y.sum(),'sum',round(e.sum(),1),'brier',round(((e-d.y)**2).mean(),4),'usual',round(((r-d.y)**2).mean(),4),'mid',round(m,1))
    c=pd.cut(p,[0,.1,.3,.5,.8]); print(pd.DataFrame(dict(p=p,y=y)).groupby(c).agg(n=('y','size'),said=('p','mean'),came=('y','mean')).round(2).to_string()); print(n.groupby('win').y.agg(['size','sum']).T.to_string())
