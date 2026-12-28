import sys; sys.path.insert(0,'/tmp/w/py'); from sntl import *; import lightgbm as lgb, pickle
A,A2,B=build('wlearn'),build('wlearn2'),build('wcheck'); print(len(A),len(A2),len(B))
place=lambda r:[(r['p']['lon']+112)/6,(r['p']['lat']-42)/4,np.cos(np.radians(r['p']['asp'])),np.sin(np.radians(r['p']['asp'])),(r['p']['el']-2800)/500]
def extra(R,inter=False):
    o=[]
    for r in R:
        w=np.array(place(r)); X=r['X']; k=X[:,[0,3,10,11]]; o.append({**r,'X':np.c_[X]+0 if not inter else np.c_[X,(k[:,:,None]*w[None,None]).reshape(len(X),-1)]})
    return o
g=lambda m,R,n:ev(R,lambda r:choose(r['z'],m(r),r['p']['hs']),n)
for l in(1e-3,1e-2): g(fitlist(A2,l),B,f'linear, all places {l}')
Ai,Bi=extra(A2,True),extra(B,True)
for l in(1e-2,.05): g(fitlist(Ai,l),Bi,f'linear with place {l}')
def gb(T,**k):
    T=[r for r in T if r['y'].any()]; X=np.concatenate([np.c_[r['X'],np.repeat([place(r)],len(r['z']),0)] for r in T]); y=np.concatenate([r['y'] for r in T]).astype(int); q=[len(r['z']) for r in T]
    d=dict(objective='binary',learning_rate=.03,num_leaves=8,min_child_samples=80,feature_fraction=.5,bagging_fraction=.7,bagging_freq=1,lambda_l2=5,verbose=-1,num_threads=4,seed=1); n=k.pop('n',300); d.update(k)
    if d['objective']=='lambdarank': d['label_gain']=[0,1]
    m=lgb.train(d,lgb.Dataset(X,y,group=q),n); return lambda r:m.predict(np.c_[r['X'],np.repeat([place(r)],len(r['z']),0)],raw_score=True)
for n in(150,400): g(gb(A2,n=n),B,f'trees {n}')
g(gb(A2,n=300,objective='lambdarank'),B,'trees, ranking 300')
t,l=gb(A2,n=300),fitlist(A2,1e-2); g(lambda r:t(r)+np.log(l(r)+1e-9),B,'trees + linear')
