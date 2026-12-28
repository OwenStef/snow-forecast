import pickle,numpy as np
A,B,W=[pickle.load(open(f'tmpc/{d}.pkl','rb')) for d in('pilold','pil88','pilw')]
for l in A[0]:
    ids=sorted(set(A[0][l])&set(B[0][l])&set(W[0][l])); r=np.array([A[1][i] for i in ids]); a,b,w=[np.array([x[0][l][i] for i in ids])*100 for x in(A,B,W)]
    for g in ['all']+sorted(set(r)):
        m=(r==g)|(g=='all'); s=lambda x:'%+.1f+-%.1f'%((x-a)[m].mean(),(x-a)[m].std()/m.sum()**.5); print(l,g.ljust(13),m.sum(),'today %.1f | .88 %.1f %s | both %.1f %s'%(a[m].mean(),b[m].mean(),s(b),w[m].mean(),s(w)))
