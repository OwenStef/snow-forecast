import sys;sys.path.insert(0,'/tmp/w/py')
from str_ import *
A=get('tw');k5=np.array([zlib.crc32(r['st'].encode())%5 for r in A]);a0=first(A,[r['s']+.3*r['X'][:,0]-.18*r['X'][:,1] for r in A]);t0=first(A,[r['s']+.3*r['X'][:,0]-.18*r['X'][:,1] for r in A],3);print(len(A),'now %.3f three %.3f'%(a0.mean(),t0.mean()),'weather only %.3f'%first(A,[r['s'] for r in A]).mean())
for nm,c in dict(page=[0,1],**{n:[0,1,i] for i,n in enumerate(NM) if i>1},gs_eps=[0,1,10,14],gs_eps_rc=[0,1,8,10,14],strength=[0,1,4,7,8],mayer=[8,9,10,12,14],mayer2=[0,1,8,9,10,12,14],allrf=list(range(18))).items():
  for l in (.03,.3):
    S=[None]*len(A)
    for f in range(5):
        w=fit([r for r,k in zip(A,k5) if k!=f],c,l)
        for i,r in enumerate(A):
            if k5[i]==f:S[i]=np.c_[r['s'],r['X'][:,c]]@w
    a=first(A,S);d=a-a0;print(f'{nm:9s} {l} {a.mean():.3f} {d.mean():+.3f}±{1.96*d.std()/len(d)**.5:.3f} three {first(A,S,3).mean():.3f}',' '.join(f'{x:.2f}' for x in w) if len(c)<8 else '')
