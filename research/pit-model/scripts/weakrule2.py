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

def boot(a,b): # difference in gain between two rules, whole stations resampled
    D=C.defaultdict(list)
    for r in R:
        H=r['p']['hs']
        for x in r['c']:
            q=[hit(x,[(0,z*H,z*H,'F') for z in f(r)],1,H)-cover([(0,z*H,z*H,'F') for z in f(r)],1,H) for f in (a,b)]; D[r['st']].append(q[0]-q[1])
    k=list(D); S=np.array([sum(D[x]) for x in k]); N_=np.array([len(D[x]) for x in k]); i=np.random.default_rng(1).integers(0,len(k),(3000,len(k))); v=S[i].sum(1)/N_[i].sum(1); print('   difference',round(S.sum()/N_.sum(),3),np.percentile(v,[2.5,97.5]).round(3))
L_=lambda r:np.expm1(g(r,1)) # water above, in units of 100 mm... per the features
ev('dry spell',lambda r:nb(r,g(r,0)))
b=lambda r:(.45,.75); boot(lambda r:nb(r,g(r,0)),b)
for c in (.3,.6,1): ev(f'dry spell + {c} mid-depth',lambda r:nb(r,g(r,0)-c*((Z-.6)/.3)**2))
for c in (.3,.6,1): ev(f'dry spell + {c} grain size',lambda r:nb(r,g(r,0)+c*r['S'][:,8+9+2]))
for c in (.3,.6): ev(f'dry spell + {c} softness',lambda r:nb(r,g(r,0)-c*g(r,3)*3))
for c in (.3,.6): ev(f'dry spell + {c} slab-hd',lambda r:nb(r,g(r,0)+c*g(r,6)))
ev('dry spell + persistent .7',lambda r:nb(r,g(r,0)+.7*soft(r)))
ev('dry spell + pers .5 + mid .3',lambda r:nb(r,g(r,0)+.5*soft(r)-.3*((Z-.6)/.3)**2)); boot(lambda r:nb(r,g(r,0)+.5*soft(r)-.3*((Z-.6)/.3)**2),b)
