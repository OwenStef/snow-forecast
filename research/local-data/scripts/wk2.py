# choose the depth where a marked weak layer is most likely within reach: chance learned at 60 depths per pit
import os,warnings; warnings.filterwarnings("ignore"); os.environ['OMP_NUM_THREADS']='1'
import sys; sys.argv_=sys.argv; from wk import *; from sklearn.linear_model import LogisticRegression; from sklearn.ensemble import HistGradientBoostingClassifier as HG; from sklearn.preprocessing import StandardScaler; from sklearn.pipeline import make_pipeline
fs=sys.argv[1:]; R=load(fs); raw={r['id']:r for f in fs for r in json.load(open(f))}; fo=np.array([zlib.crc32((r['p']['cell']+'w').encode())%6 for r in R]); M=50; Z=(np.arange(M)+.5)/M; K='NRXFDSCM'; prior=np.r_[W0,.3,-.18]
def grid(r):
    q=raw[r['p']['id']]; hs=r['p']['hs']; k=hs/r['H0'] if 'H0' in r else hs/q['H']; z=Z*hs; tol=r['tol']; p=r['p']
    s=np.concatenate([r['X'],r['e']],1)@prior; e=np.exp(s-s.max()); e/=e.sum(); D=abs(z[:,None]-r['at'][None]); near=D<=tol
    L=[(a*k,b*k,c,h) for a,b,c,h in q['L']]; idx=np.array([next((i for i,l in enumerate(L) if x<l[1]),len(L)-1) for x in z]); cl=np.array([[L[i][2]==c for c in K] for i in idx],float); hd=np.array([L[i][3] for i in idx])
    W=(abs(z[:,None]-z[None])<=tol).astype(float); fr=W@cl/W.sum(1,keepdims=True); lo=np.array([hd[w>0].min() for w in W]); up=np.array([hd[max(0,i-6):i+1].max() for i in range(M)])
    a=np.radians(p['asp']); ns=0 if p.get('flat') else np.cos(a)*(-1 if p['S'] else 1); m=p['m']%12 if not p['S'] else p['m']-6; top=np.array([r['X'][d.argmin()] for d in D])
    o=np.ones(M); lin=[Z,Z*Z,Z**3,np.log1p(z/20),np.log1p((hs-z)/20),near@e,(near*s).max(1)-s.max(),np.where(near.any(1),(np.where(near,s,-9)).max(1)-s.max(),-6),*fr.T,lo/3,up/3,(up-lo)/3,o*np.log(hs/100),Z*np.log(hs/100),o*ns,Z*ns,o*m/4,Z*m/4]
    X=np.stack(lin,1); y=np.array([any(x+tol>=l[0] and x-tol<=l[1] for l in r['c']) for x in z]); ok=z>=8
    return X,np.concatenate([X,top],1),y,ok,z
if __name__=='__main__':
    G=[grid(r) for r in R]; print(len(R)); 
    for q in(.4,.45,.5,.55,.6): ev(f'{q:.2f} down',R,[q*r['p']['hs'] for r in R])
    pg=ev('page',R,[r['W'][0] if len(r['W']) else .6*r['p']['hs'] for r in R])
    mk={'logit place':(lambda:make_pipeline(StandardScaler(),LogisticRegression(solver="lbfgs",C=.01,max_iter=500)),lambda g:g[0][:,[0,1,2,3,4,19,20,21,22,23,24]]),'logit':(lambda:make_pipeline(StandardScaler(),LogisticRegression(solver="lbfgs",C=.003,max_iter=500)),lambda g:g[0]),'logit+':(lambda:make_pipeline(StandardScaler(),LogisticRegression(solver="lbfgs",C=.003,max_iter=500)),lambda g:g[1]),'boost':(lambda:HG(max_iter=80,learning_rate=.05,max_leaf_nodes=6,min_samples_leaf=300,l2_regularization=10),lambda g:g[0]),'boost+':(lambda:HG(max_iter=80,learning_rate=.05,max_leaf_nodes=6,min_samples_leaf=300,l2_regularization=10),lambda g:g[1])}
    for n,(mm,fx) in mk.items():
        out=[None]*len(R)
        for f in range(6):
            tr=[i for i in range(len(R)) if fo[i]!=f]; m=mm().fit(np.concatenate([fx(G[i]) for i in tr]),np.concatenate([G[i][2] for i in tr]))
            for i in np.flatnonzero(fo==f): q=m.predict_proba(fx(G[i]))[:,1]; out[i]=G[i][4][np.argmax(np.where(G[i][3],q,-1))]
        a=ev(n,R,out); d=a-pg; print('      vs page %+.3f +- %.3f'%(d.mean(),d.std()/len(d)**.5))
