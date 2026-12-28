import sys; sys.path.insert(0,'/tmp/w/py'); from prof import *
R=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); B=lambda r:np.concatenate([r['W'],r['S']],1)
mu,sd,b=fit(np.concatenate([B(r) for r in R]),np.concatenate([r['o'] for r in R]),8,1e-2)
b=b.copy(); w=b[1:]/sd[:,None]; w0=b[0]-mu@w; w=np.r_[[w0],w]; w-=w.mean(1,keepdims=True) # plain weights: intercept, then one per number
json.dump([[float(f'{x:.5g}') for x in r] for r in w],open('/tmp/w/weights.json','w')); print(w.shape)
