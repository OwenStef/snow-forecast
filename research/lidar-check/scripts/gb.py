# can a richer reading of the terrain explain the leftover pattern? boosted trees, whole 1 km blocks left out, tuning squares only
import sys,numpy as np
from scipy.ndimage import uniform_filter,map_coordinates,distance_transform_edt
from sklearn.ensemble import HistGradientBoostingRegressor as GB
from sklearn.linear_model import RidgeCV
from fix import feats
d=dict(np.load(sys.argv[1]));d.pop('flights');G=np.load(sys.argv[1][:-4]+'_ground.npy');bad=~np.isfinite(G);G=G[tuple(distance_transform_edt(bad,return_distances=False,return_indices=True))][::2,::2] # 10 m
I,J=np.mgrid[:G.shape[0],:G.shape[1]];E={}
for az in range(0,360,45):
    a=np.radians(az)
    for far in(100,300,900):
        b=np.full(G.shape,-9.,'f4')
        for r in np.linspace(far/6,far,6): b=np.maximum(b,(map_coordinates(G,[I-np.cos(a)*r/10,J+np.sin(a)*r/10],order=1,mode='nearest')-G)/r)
        E[f'sx{az}_{far}']=b
for m in(50,100,200,400,1000): E[f'tpi{m}']=G-uniform_filter(G,m//10|1)
tr=np.zeros((200,180));c=((d['x']-601000)//50).astype(int);r=((4872000-d['y'])//50).astype(int);tr[r,c]=d['tree']
for m in(3,7): E[f'trees{m}']=None
u=(d['tree']<.1)&(d['half']==0);D={k:v[u] for k,v in d.items()};r,c=r[u],c[u]
X={k:(uniform_filter(tr,int(k[5:]))[r,c] if k[:5]=='trees' else v[:1000,:900].reshape(200,5,180,5).mean((1,3))[r,c]) for k,v in E.items()};X['tree']=D['tree']
X.update(feats(D));X=np.stack(list(X.values()),1)
ff=np.unique(D['fl'],return_inverse=True)[1];n=np.bincount(ff);M=lambda v:(np.bincount(ff,v)/n)[ff];o=M(D['obs']);e=(D['obs']-o-(D['mod']-M(D['mod'])))/o;big=o>40
B=np.unique(D['block']);g=dict(zip(B,np.random.default_rng(0).permutation(len(B))%5));g=np.array([g[b] for b in D['block']]);s=lambda p:100*np.mean([np.abs(e-p)[(ff==f)].mean() for f in np.unique(ff[big])])
print('leftover pattern miss',round(s(0*e),1))
mu,sd=X[big].mean(0),X[big].std(0)+1e-9;Z=(X-mu)/sd
A_=0
for n_,mk,A in(('straight lines (ridge)',lambda:RidgeCV([1e2,1e3,1e4,1e5]),Z),('boosted trees',lambda:GB(max_iter=120,learning_rate=.05,max_leaf_nodes=8,min_samples_leaf=150,l2_regularization=5),X)):
    p=np.zeros(len(e))
    for k in range(5):
        t=(g!=k)&big;p[g==k]=mk().fit(A[t],e[t]).predict(A[g==k])
    print(n_,round(s(p),1),'r',np.corrcoef(p[big],e[big])[0,1].round(2))
