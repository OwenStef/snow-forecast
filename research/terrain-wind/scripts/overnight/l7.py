import sys
from gw import *; from gw2 import skill,ets
from sklearn.ensemble import HistGradientBoostingRegressor as HG
from sklearn.cluster import KMeans
P=pd.read_csv('big/points.csv').set_index('id'); g=pd.Series(KMeans(40,n_init=3,random_state=0).fit_predict(np.c_[P.lat*69,P.lon*52]),P.index); fo=pd.Series(np.random.default_rng(2).permutation(40)%5,range(40))
v=np.array([.8,.5,2.7,1.4,.6,1.1,.5,.8,.5]); x=L('table_x')
for d in(x,w,late,f2,f3):
    pass
late=late.reset_index(drop=True)
def prep(d):
    d['L0']=av(d,v); X=d[M].values; d['sd']=np.nanstd(X,1); d['hi']=np.nanmax(X,1); d['lo']=np.nanmin(X,1); d['fold']=d.id.map(g).map(fo).values
    F=np.where(np.isfinite(X),X,d.L0.values[:,None]); 
    for i,m in enumerate(M): d['q_'+m]=F[:,i]
    d['ux']=np.sin(np.radians(d.dir)); d['uy']=np.cos(np.radians(d.dir)); return d
S={'x':prep(x),'w':prep(w),'late':prep(late),'f2':prep(f2),'f3':prep(f3)}; Q=['q_'+m for m in M]
def fit(n,t):
    y=t.obs.values
    if n=='L1': A=np.c_[np.ones(len(t)),t.L0]; b=np.linalg.lstsq(A,y,rcond=None)[0]; return lambda d:b[0]+b[1]*d.L0.values
    if n=='L2': p=np.r_[np.linspace(0,.99,100),.993,.996,.998,.999]; a,b=np.quantile(t.L0,p),np.quantile(y,p); return lambda d:np.where(d.L0>a[-1],d.L0+b[-1]-a[-1],np.interp(d.L0,a,b))
    if n=='L3': Z=lambda d:np.c_[np.ones(len(d)),d[Q].values,d.sd]; b=np.linalg.solve(Z(t).T@Z(t)+np.eye(11)*10,Z(t).T@y); return lambda d:Z(d)@b
    E=Q+['L0','sd','hi','lo']+(['w7','ux','uy'] if n=='L5' else []); m=HG(max_iter=200,learning_rate=.06,max_leaf_nodes=12,min_samples_leaf=400,l2_regularization=20,random_state=0).fit(t[E],y-t.L0); return lambda d:d.L0.values+m.predict(d[E])
def cal(d,c):
    o=d.obs.values
    return ' '.join(f'{a}-{b}:{c[k].mean():.0f}/{o[k].mean():.0f}' for a,b in((15,25),(25,35),(35,45),(45,55),(55,99)) for k in[(c>=a)&(c<b)] if k.sum()>30)
def rep(l,d,c):
    o,e0=d.obs.values,d.L0.values; u,ii=np.unique(d.day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u)))
    q=100*(np.bincount(ii,abs(c-o))[r].sum(1)/np.bincount(ii,abs(e0-o))[r].sum(1)-1); z=dict(miss=100*(abs(c-o).mean()/abs(e0-o).mean()-1),sq=100*(((c-o)**2).mean()/((e0-o)**2).mean()-1))
    def et(p,k): h=((p>=k)&(o>=k)); f=((p>=k)&(o<k)); m=((p<k)&(o>=k)); return np.stack([np.bincount(ii,s,len(u)) for s in(h,f,m,np.ones(len(o)))],1)
    def E(a): h,f,m,n=a.T if a.ndim>1 else a; rr=(h+f)*(h+m)/n; return (h-rr)/(h+f+m-rr)
    s=f'{l:16s} miss {z["miss"]:+.2f}% ({np.quantile(q,.025):+.2f} {np.quantile(q,.975):+.2f}) sq {z["sq"]:+.1f}% bias {(c-o).mean():+.1f}'
    for k in(35,45,55): A,B=et(e0,k),et(c,k); dd=E(B[r].sum(1))-E(A[r].sum(1)); s+=f' | {k}: {E(A.sum(0)):.3f}->{E(B.sum(0)):.3f} ({np.quantile(dd,.025):+.3f} {np.quantile(dd,.975):+.3f}) {int(B.sum(0)[0])}/{int(B.sum(0)[1])}'
    print(s,flush=True)
if __name__=='__main__':
    t=S['x']; print('when we say X, measured is: ',{k:cal(d,d.L0.values) for k,d in S.items()})
    n=sys.argv[1:]
    for k in n:
        c=np.zeros(len(t))
        for q in range(5): te=(t.fold==q).values; c[te]=fit(k,t[~te])(t[te])
        rep(k+' tuning',t,c); z=t.id.isin(ski).values; rep('   ski',t[z],c[z])
