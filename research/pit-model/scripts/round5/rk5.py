import sys; sys.path.insert(0,'/tmp/w/py')
from rk4 import *
w=np.array(json.load(open('/tmp/w/linw.json'))); T=[nz(r) for r in late+O]
S=[np.exp(r['X']@w-(r['X']@w).max()) for r in T]
def go(n,S,i,ref=None):
    x=pit([T[j] for j in i],[S[j] for j in i],n)
    if ref is not None: print('      %+.3f±%.3f'%((x-ref).mean(),1.96*(x-ref).std()/len(x)**.5))
    return x
A=range(len(late)); B=range(len(late),len(T)); ra=go('US late',S,A); rb=go('outside',S,B)
for t in(.25,.35,.5,.65,.8,1):
    for m in('box','tri'):
        k=lambda d:(d<=t)*1. if m=='box' else np.clip(1-d/(1.5*t),0,1)
        Q=[(k(np.abs(r['z'][:,None]-r['z'][None])/(max(10,.1*r['H'])/r['H']))@s) for r,s in zip(T,S)]; go(f'{m} {t}',Q,A,ra); go(f'{m} {t} out',Q,B,rb)
