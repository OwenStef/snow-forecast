import os,warnings; warnings.filterwarnings("ignore"); os.environ['OMP_NUM_THREADS']='1'
import json,sys,zlib,numpy as np,collections as C; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import obs,conc
from sklearn.linear_model import LogisticRegression; from sklearn.preprocessing import StandardScaler; from sklearn.pipeline import make_pipeline
from wk import ev
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3')]; R=[]
for r in json.load(open('d1.json')):
    p=P[r['id']]; c=conc(p)
    if not c or not r['C']: continue
    k=p['hs']/r['H']; tol=max(10,.1*p['hs']); h=lambda A:np.array([any(a*k+tol>=l[0] and a*k-tol<=l[1] for l in c) for a in A]); S=np.array(r['C']); Zz=np.array(r['Z'])
    R.append(dict(p=p,reg=p['reg'],c=c,tol=tol,k=k,at=S[:,0],X=S[:,1:],y=h(S[:,0]),zx=Zz[:,1:],zy=h(Zz[:,0]),z=Zz[:,0],W0=r['W0'],W=r['W'],H=r['H']))
fo=np.array([zlib.crc32((r['p']['cell']+'w').encode())%6 for r in R]); print(len(R))
for q in(.4,.45,.5): ev(f'{q} down',R,[q*r['p']['hs'] for r in R])
pg=ev('page',R,[r['W0'][0]*r['k'] if r['W0'] else .5*r['p']['hs'] for r in R])
nf=R[0]['X'].shape[1]
def go(n,cols,c_,both,at='surf'):
    o=[None]*len(R)
    for f in range(6):
        tr=[r for r,g in zip(R,fo) if g!=f]; m=make_pipeline(StandardScaler(),LogisticRegression(solver='lbfgs',C=c_,max_iter=500)).fit(np.concatenate([x[:,cols] for r in tr for x in ([r['zx'],r['X']] if both else [r['zx']])]),np.concatenate([y for r in tr for y in([r['zy'],r['y']] if both else [r['zy']])]))
        for i in np.flatnonzero(fo==f): r=R[i]; X,a=(r['X'],r['at']) if at=='surf' else (r['zx'],r['z']); o[i]=a[np.argmax(m.predict_proba(X[:,cols])[:,1])]*r['k']
    a=ev(n,R,o); d=a-pg; print('      vs page %+.3f +- %.3f'%(d.mean(),d.std()/len(d)**.5))
if __name__=='__main__':
    A=np.arange(nf); N=np.arange(nf-12)
    for c_ in(.001,.003): go(f'grid C{c_}',A,c_,False,'grid'); go(f'surfaces C{c_}',A,c_,False); go(f'surfaces, no region C{c_}',N,c_,False)
    go('surfaces, learned on both',A,.003,True)
