import sys; sys.path.insert(0,'/tmp/w/py')
from coast2 import *; import lightgbm as lgb
a=[r for r in load('/tmp/w/ffxR-all.jsonl') if r['c']]; b=[r for r in load('/tmp/w/ffxRN-all.jsonl') if r['c']]; late=[r for r in a if r['p']['y']>2020]; O=outside(); 
def rel(r,s=0,ex=True):
    X=r['X']; n=len(X); rk=lambda c:(np.argsort(np.argsort(-X[:,c],kind='stable'))/max(1,n-1)); H=r['hs']
    if not ex: return X
    return np.c_[X,rk(0),rk(3),rk(10),rk(5),np.full(n,n),np.full(n,H),np.r_[X[1:,[0,3,10,11]],np.zeros((1,4))],np.r_[np.zeros((1,4)),X[:-1,[0,3,10,11]]]]
Q={id(r):rel(r) for r in a+b+O}
Y=sorted({r['p']['y'] for r in late+O})
def cv(name,T,fit,Q=Q,ref=None):
    P={}
    for f in Y:
        tr=[r for r in T if r['p']['y']!=f and r['y'].any()]; te=[r for r in late+O if r['p']['y']==f]
        for r,p in zip(te,fit(tr,te,Q)): P[id(r)]=p
    A=np.r_[pit(late,[P[id(r)] for r in late],name+' US'),pit(O,[P[id(r)] for r in O],name+' out')]
    if ref is not None: d=A-ref; u=d[:len(late)]; print('    vs ref US %+.4f±%.4f'%(u.mean(),1.96*u.std()/len(u)**.5))
    return P,A
def gb(n=300,**k):
    def f(tr,te,Q):
        X=np.concatenate([Q[id(r)] for r in tr]); y=np.concatenate([r['y'] for r in tr]).astype(int)
        pr=dict(objective='binary',learning_rate=.04,num_leaves=8,min_data_in_leaf=200,feature_fraction=.5,bagging_fraction=.7,bagging_freq=1,lambda_l2=20,verbose=-1,num_threads=4,seed=1)|k
        m=lgb.train(pr,lgb.Dataset(X,y),n); return [m.predict(Q[id(r)],raw_score=True) for r in te]
    return f
if __name__=='__main__':
    T=a+O; R0,A0=cv('base',T,gb())
    cv('plain 32 numbers',T,gb(),{id(r):r['X'] for r in T},A0)
    cv('+weather only copy',T+b,gb(),Q,A0); cv('no outside',a,gb(),Q,A0)
    cv('small 4 leaves 500',T,gb(500,num_leaves=4),Q,A0); cv('16 leaves',T,gb(300,num_leaves=16),Q,A0); cv('600',T,gb(600),Q,A0); cv('150',T,gb(150),Q,A0)
