from l7 import *
t=S['x']
Z=np.c_[np.ones(len(t)),t[Q].values,t.sd]; print('L3',dict(zip(['c']+M+['sd'],np.linalg.solve(Z.T@Z+np.eye(11)*10,Z.T@t.obs.values).round(2))))
R={}
for n in('L3','L4'):
    F=[fit(n,t[t.fold!=q]) for q in range(5)]; print(n)
    for k in('w','late','f2','f3'):
        d=S[k]; c=np.zeros(len(d))
        for q in range(5): te=(d.fold==q).values; c[te]=F[q](d[te])
        for l,z in((k,np.ones(len(d),bool)),(k+' ski',d.id.isin(ski).values),(k+' exposed',d.id.isin(ex).values)): rep(l,d[z],c[z])
