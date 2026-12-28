import sys; sys.path.insert(0,'/tmp/w/py'); from sntl import *; import pickle,time
from join import strict
t0=time.time(); A,B=build('wlearn2'),build('wcheck'); pickle.dump((A,B),open('/tmp/w/ab.pkl','wb')); m=fitlist(A,1e-2); print(len(A),len(B),time.time()-t0)
G={1:[(.6,),(.5,)],2:[(.5,.8),(.35,.6)],3:[(.3,.55,.85),(.25,.5,.75)],4:[(.2,.4,.6,.85)]}
for n in 1,2,3,4:
    for a in G[n]: ev(B,lambda r:a,f'{n} fixed {a}')
    ev(B,lambda r:choose(r['z'],smooth(r['z'],m(r),r['p']['hs']),r['p']['hs'],n),f'{n} learned summed'); ev(B,lambda r:choose(r['z'],m(r),r['p']['hs'],n),f'{n} learned')
def st(f,nm):
    h=[];c=[]
    for r in B:
        H=r['p']['hs'];t=max(10,.1*H);W=f(r);zz=np.linspace(8,H,60)
        for x in r['c']: h.append(any(abs(w*H-x[0])<=t for w in W)); c.append(np.mean([any(abs(w*H-a)<=t for w in W) for a in zz]))
    print(f'  top of layer {nm:28s} {np.mean(h):.3f} covers {np.mean(c):.3f}',flush=True)
for n in 1,2,3,4:
    for a in G[n]: st(lambda r:a,f'{n} fixed {a}')
    st(lambda r:choose(r['z'],m(r),r['p']['hs'],n),f'{n} learned')
