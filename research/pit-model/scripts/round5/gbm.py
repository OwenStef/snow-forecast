import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *; import pickle, lightgbm as lgb, obsfit
R=pickle.load(open('/tmp/w/hist.pkl','rb')); F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); s8=slice(None,None,2)
FI=[CL.index('F'),CL.index('D')]
def ev(P,R,name):
    m=[];b=[];c=[];so=[]
    for e,r in zip(P,R):
        raw=r['S'][:,C7]>0; q=e.copy(); q[:,C7]=-1; k=q.argmax(1); k[raw&(e[:,C7]>=.07)]=C7; v=np.mean(SM[k,r['o']]); m.append(v); bot=Z>=.75
        if 135<=r['p']['asp']<=247: so.append(v)
        b.append((np.isin(k,FI)[bot].mean()>=.5)==(np.isin(r['o'],FI)[bot].mean()>=.5))
        # best expected match
        q=(e@SM); c.append(SM[q.argmax(1),r['o']].mean())
    print(f'{name:22s} types {np.mean(m):.3f} hedged {np.mean(c):.3f} south {np.mean(so):.3f} base {np.mean(b):.3f}',flush=True); return np.array(m)
def lin(tr,te):
    w=train(tr); O=[]
    for r in te: s=(np.c_[np.ones(N),B(r)]@w)[:,:8]; e=np.exp(s-s.max(1,keepdims=True)); O.append(e/e.sum(1,keepdims=True))
    return O
def gb(tr,te,X,**k):
    pr=dict(objective='multiclass',num_class=8,learning_rate=.05,num_leaves=15,min_data_in_leaf=1500,feature_fraction=.4,bagging_fraction=.6,bagging_freq=1,lambda_l2=20,verbose=-1,num_threads=4)|k; n=pr.pop('n',150)
    m=lgb.train(pr,lgb.Dataset(np.concatenate([X(r)[s8] for r in tr]),np.concatenate([r['o'][s8] for r in tr])),n); P=m.predict(np.concatenate([X(r) for r in te])); return list(P.reshape(len(te),N,8))
full=lambda r:np.c_[B(r),r['H']]
out={}
def cv(name,f):
    P=[None]*len(R)
    for k in range(5):
        i=np.where(F==k)[0]; q=f([r for r,a in zip(R,F) if a!=k],[R[x] for x in i])
        for x,e in zip(i,q): P[x]=e
    out[name]=P; ev(P,R,name)
cv('linear',lin); cv('gb plain',lambda a,b:gb(a,b,B)); cv('gb hist',lambda a,b:gb(a,b,full)); cv('gb hist small',lambda a,b:gb(a,b,full,num_leaves=6,n=200))
ev([(a+b)/2 for a,b in zip(out['linear'],out['gb hist'])],R,'mix')
pickle.dump(out,open('/tmp/w/gbcv.pkl','wb'))
