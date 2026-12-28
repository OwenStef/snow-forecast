# ways of picking two weak layers, on the 600 tuning pits, stations left out
import sys; sys.path.insert(0,'/tmp/w/py'); from learn import *; import zlib
R=[r for r in load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]) if r['c']]; F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); print(len(R),'pits with a layer of concern',sum(len(r['c']) for r in R))
def ev(n,f):
    h=[];c=[];s=[]
    for r in R:
        H=r['p']['hs']; W=[(0,z*H,z*H,'F') for z in f(r)]
        for x in r['c']: h.append(hit(x,W,1,H)); c.append(cover(W,1,H)); s.append(r['st'])
    print(f"{n:34s} found {np.mean(h):.3f} covered {np.mean(c):.3f} gain {np.mean(h)-np.mean(c):+.3f}",flush=True)
for a in ((.5,.8),(.45,.75),(.4,.8),(.5,.75),(.6,.85),(.35,.65)): ev('fixed '+str(a),lambda r:a)
K={}
nm=16+8 # first 'snow' extras: gap, load, load^2, soft, size step, slab, slab-hd, gap*size, gap*load
def two(r,s,mind=8):
    H=r['p']['hs']; return [Z[i] for i in picks(np.maximum(s,0),H)]
def nb(r,s,n=2): # best single layers, a tolerance apart
    H=r['p']['hs']; t=max(10,.1*H)/H; ok=Z*H>=8; o=[]
    for _ in range(n):
        if not ok.any(): break
        i=int(np.argmax(np.where(ok,s,-9))); o.append(Z[i]); ok&=np.abs(Z-Z[i])>2*t
    return o
g=lambda r,k:r['S'][:,8+k]
soft=lambda r:(np.isin(r['S'][:,:8].argmax(1),[3,4,5]))
ev('longest dry spell buried',lambda r:nb(r,g(r,0)))
ev('dry spell + persistent',lambda r:nb(r,g(r,0)*soft(r)))
ev('size step + slab harder',lambda r:nb(r,g(r,4)+g(r,6)))
ev('dry spell+size step+slab',lambda r:nb(r,g(r,0)/2+g(r,4)+g(r,6)))
prior=lambda c,w:(lambda z:np.exp(-(z-.5)**2/2/w**2)+c*np.exp(-(z-.8)**2/2/w**2))
for nme,q in (('dry spell',lambda r:g(r,0)),('combo',lambda r:g(r,0)/2+g(r,4)+g(r,6)),('soft persistent',lambda r:soft(r)*1.)):
    for w in (.05,.1):
        def f(r,q=q,w=w): # best layer close to each fixed depth
            o=[]
            for c in (.5,.8):
                s=q(r)-((Z-c)/w)**2; o.append(Z[int(np.argmax(s))])
            return o
        ev(f'{nme} near 50/80, w{w}',f)
# learned chances, place only, snow only, both, averaged with a depth curve
for kind in('place','snow','both'):
    for l in (1e-2,1e-1):
        P=[None]*len(R)
        for k in range(5):
            tr=[r for r,a in zip(R,F) if a!=k]; M=fit(np.concatenate([X_[kind](r) for r in tr]),np.concatenate([r['wk'].astype(int) for r in tr]),2,l,np.concatenate([np.full(N,1/max(1,r['wk'].sum())) for r in tr]))
            for i,r in enumerate(R):
                if F[i]==k: P[i]=prob(M,X_[kind](r))[:,1]
        d={id(r):p for r,p in zip(R,P)}; ev(f'learned {kind} {l}',lambda r:two(r,d[id(r)]))
