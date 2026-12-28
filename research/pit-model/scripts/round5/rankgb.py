import sys; sys.path.insert(0,'/tmp/w/py')
from coast2 import *; import lightgbm as lgb
a=[r for r in load('/tmp/w/ffxR-all.jsonl') if r['c']]; late=[r for r in a if r['p']['y']>2020]; O=outside(); T=a+O
def rel(r):
    X=r['X']; n=len(X); rk=lambda c:(np.argsort(np.argsort(-X[:,c]))/max(1,n-1)); H=r['hs']
    return np.c_[X,rk(0),rk(3),rk(10),rk(5),np.full(n,n),np.full(n,H),np.full(n,r['asp'] if 'asp' in r else r['p']['asp']),np.r_[X[1:,[0,3,10,11]],np.zeros((1,4))],np.r_[np.zeros((1,4)),X[:-1,[0,3,10,11]]]]
Q={id(r):rel(r) for r in T}
def run(name,fit):
    P={}
    for f in range(5):
        tr=[r for r in T if fl(r['st'])!=f and r['y'].any()]; te=[r for r in late+O if fl(r['st'])==f]
        for r,p in zip(te,fit(tr,te)): P[id(r)]=p
    g=lambda S,n,Z:pit(S,[Z[id(r)] for r in S],name+' '+n); o=(g(late,'US',P),g(O,'out',P))
    return P,o
def lin(tr,te): m=fitlist(tr,1e-3); return [m(r) for r in te]
def rk(obj,**k):
    def f(tr,te):
        X=np.concatenate([Q[id(r)] for r in tr]); y=np.concatenate([r['y'] for r in tr]).astype(int); g=[len(r['z']) for r in tr]
        pr=dict(objective=obj,learning_rate=.04,num_leaves=8,min_data_in_leaf=200,feature_fraction=.5,bagging_fraction=.7,bagging_freq=1,lambda_l2=20,verbose=-1,num_threads=4)|k; n=pr.pop('n',300)
        m=lgb.train(pr,lgb.Dataset(X,y,group=g if obj!='binary' else None),n); return [m.predict(Q[id(r)],raw_score=True) for r in te]
    return f
L,l=run('linear',lin); B,b=run('gb binary',rk('binary')); G,g=run('gb rank',rk('lambdarank',lambdarank_truncation_level=3))
pr=lambda s:np.exp(s-s.max())/np.exp(s-s.max()).sum()
M={k:np.log(pr(np.log(L[k]+1e-9)))+.5*B[k] for k in L}
for n,Z in dict(mix=M,sm_lin={id(r):smooth(r['z'],L[id(r)],r['hs']) for r in late+O},sm_gb={id(r):smooth(r['z'],1/(1+np.exp(-B[id(r)])),r['hs']) for r in late+O}).items():
    for S,s,ref in((late,'US',l[0]),(O,'out',l[1])): x=pit(S,[Z[id(r)] for r in S],n+' '+s); d=x-ref; print('   vs linear %+.4f±%.4f'%(d.mean(),1.96*d.std()/len(d)**.5))
for n,x in(('gbb',b),('gbr',g)): print(n,*['%+.4f±%.4f'%((i-j).mean(),1.96*(i-j).std()/len(i)**.5) for i,j in zip(x,l)])
