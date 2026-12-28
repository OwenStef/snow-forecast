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

base=lambda r:g(r,0)-1.8*g(r,3); inn=lambda r:(Z*r['p']['hs']>=20)&(Z*r['p']['hs']<=85)
ev('page rule',lambda r:nb(r,base(r)))
for c in(.3,.8,3): ev(f'only 20 to 85 cm, weight {c}',lambda r:nb(r,base(r)+c*inn(r)))
ev('water above within reason',lambda r:nb(r,base(r)-.5*np.abs(g(r,1)-np.log1p(1.2))))
for d in(90,120): ev(f'thin (<{d} cm): base first',lambda r:nb(r,base(r)+(3*(Z>.85) if r['L']['H']<d else 0)))
crust=lambda r:np.convolve(r['S'][:,6],np.ones(3),'same')>0
for c in(.3,-.3): ev(f'by a crust {c}',lambda r:nb(r,base(r)+c*crust(r)))
co=lambda r:r['p']['r'] in('WA','OR','CA')
for nme,q in(('coast',co),('inland',lambda r:not co(r))):
    A=R; R=[r for r in A if q(r)]; ev(nme+' page rule',lambda r:nb(r,base(r))); ev(nme+' fixed',lambda r:(.45,.75)); R=A
