import sys;sys.path.insert(0,'/tmp/w/py')
from str_ import *
A,V,W=get('tw'),get('tv'),get('wlock');now=lambda r:r['s']+.3*r['X'][:,0]-.18*r['X'][:,1]
E=get('ext');ids={r['p']['id'] for r in A+V};E=[r for r in E if r['p']['id'] not in ids]
print(len(A+V),'ext',len(E),'wlock',len(W),'shared',len(ids&{r['p']['id'] for r in W}))
for nm,c in(('two',[10,12]),('two+gap+soft',[0,1,10,12])):
    w=fit(A+V,c,.03);print(nm,np.round(w,4))
    for t,R in(('ext',E),('locked, already scored',W)):
        S0=[now(r) for r in R];S=[np.c_[r['s'],r['X'][:,c]]@w for r in R];a,b=first(R,S0),first(R,S);d=b-a;a3,b3=first(R,S0,3),first(R,S,3);print(f'  {t}: first {a.mean():.3f}->{b.mean():.3f} {d.mean():+.3f}±{1.96*d.std()/len(d)**.5:.3f} three {a3.mean():.3f}->{b3.mean():.3f} better {int((d>0).sum())} worse {int((d<0).sum())}')
        if t[0]=='l':
            q=np.array([r['p']['asp'] in(135,180,225) for r in R]);print('   sunny',q.sum(),a[q].mean(),b[q].mean(),' first at 60%%: %.3f'%np.mean([max(hit(x,[(0,.6*r['hs'],.6*r['hs'],0)],1,r['hs']) for x in r['c']) for r in R]))
