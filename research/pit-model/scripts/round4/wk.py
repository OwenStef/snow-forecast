import sys; sys.path.insert(0,'/tmp/w/py'); from sntl import *
def load(f,ex=None):
    R=[]
    for l in open(f):
        d=json.loads(l)
        if not d['z']: continue
        z=np.array(d['z']);X=np.array(d['X'],float)
        if ex: X=np.c_[X,ex(d,X)]
        H=d['hs'];t=max(10,.1*H)
        y=np.array([any(l[0]-t/2<=a*H<=l[0]+t/2 or (l[0]-3<=a*H<=min(l[1],l[0]+15)) for l in d['c']) for a in z]); R.append(dict(d,z=z,X=X,y=y,p=d))
    return R
def rep(B,m,nm,ns=(1,2,3)):
    o=[]
    for n in ns:
        h=[];c=[];s=[];s5=[]
        for r in B:
            H=r['hs'];t=max(10,.1*H);t5=max(5,.05*H);W=choose(r['z'],m(r),H,n) if callable(m) else m[n]; Q=[(0,w*H,w*H,0) for w in W]
            for x in r['c']: h.append(hit(x,Q,1,H)); s.append(any(abs(w*H-x[0])<=t for w in W)); s5.append(any(abs(w*H-x[0])<=t5 for w in W))
            c.append(cover(Q,1,H))
        o.append(f'{n}: {np.mean(h):.3f} cov {np.mean(c):.3f} top {np.mean(s):.3f} 5cm {np.mean(s5):.3f}')
    print(f'{nm:26s}',' | '.join(o),len(h),flush=True)
FIX={1:(.6,),2:(.5,.8),3:(.25,.5,.75)}
