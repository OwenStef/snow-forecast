# settle the weak-layer chooser: strength of shrinkage, features, region hints, and the per-layer form
import sys; sys.argv=['x','c1.json','c2.json']; exec(open('/tmp/w/wk2.py').read().split("if __name__")[0]); G=[grid(r) for r in R]; print(len(R))
def run(n,X,C_,w=None):
    out=[None]*len(R)
    for f in range(6):
        tr=[i for i in range(len(R)) if fo[i]!=f]; m=make_pipeline(StandardScaler(),LogisticRegression(solver='lbfgs',C=C_,max_iter=400)).fit(np.concatenate([X[i][::2] for i in tr]),np.concatenate([G[i][2][::2] for i in tr]))
        for i in np.flatnonzero(fo==f): out[i]=G[i][4][np.argmax(np.where(G[i][3],m.predict_proba(X[i])[:,1],-1))]
    a=ev(n,R,out); d=a-pg; print('      vs page %+.3f +- %.3f'%(d.mean(),d.std()/len(d)**.5)); return out
pg=ev('page',R,[r['W'][0] if len(r['W']) else .6*r['p']['hs'] for r in R])
A=[g[0] for g in G]; B=[g[1] for g in G]
for c in(.0003,.001,.003,.01): run(f'logit C{c}',A,c)
for c in(.0003,.001,.003): run(f'logit+ C{c}',B,c)
Q=[np.concatenate([a,a[:,:3]*(r['reg']in('BC interior','Rockies')),a[:,:3]*(r['reg']=='Scandinavia'),a[:,:3]*(r['reg']=='South'),a[:,:3]*(r['reg']=='BC coast')],1) for a,r in zip(A,R)]; run('logit + region depth',Q,.003)
