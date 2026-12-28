import sys;sys.path.insert(0,'/tmp/w/py')
from str_ import *
A,V=get('tw'),get('tv');now=lambda r:r['s']+.3*r['X'][:,0]-.18*r['X'][:,1]
ov={r['p']['id'] for r in A}&{r['p']['id'] for r in V}; st={r['st'] for r in A}&{r['st'] for r in V}; print(len(A),len(V),'same pits',len(ov),'V at tuning stations',sum(r['st'] in st for r in V),'years',sorted({r['p']['y'] for r in A}),sorted({r['p']['y'] for r in V}))
v0,t0=first(V,[now(r) for r in V]),first(V,[now(r) for r in V],3)
for nm,c,l in(('CHOSEN mayer',[8,9,10,12,14],.03),('mayer',[8,9,10,12,14],.3),('gs_eps',[0,1,10,14],.03),('mayer2',[0,1,8,9,10,12,14],.3)):
    w=fit(A,c,l);T=[np.c_[r['s'],r['X'][:,c]]@w for r in V];v=first(V,T);d=v-v0;print(f'{nm}: now {v0.mean():.3f} new {v.mean():.3f} {d.mean():+.3f}±{1.96*d.std()/len(d)**.5:.3f} better {int((d>0).sum())} worse {int((d<0).sum())} | three {t0.mean():.3f} -> {first(V,T,3).mean():.3f}',np.round(w,3))
