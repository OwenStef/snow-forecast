# whole modeled profiles read with the learned step (stations left out), checked on crusts, base and share of each grain type
import sys; sys.path.insert(0,'/tmp/w/py'); from learn import *; import zlib
def layered(r,G,asp=None,L=None,ct=.12,bias=None,q=None):
    p=r['p'] if asp is None else {**r['p'],'asp':asp}; L=L or r['L']; z=(L['top']+L['bot'])/2/L['H']; S,_=snow({**L},z) ; n=len(z)
    P=prob(G,np.concatenate([where(p,z,L['H']),snowi(L)],1)); return P
def snowi(L): # features for every layer in its own order
    z=(L['top']+L['bot'])/2/L['H']; S,j=snow(L,z); assert (j==np.arange(len(z))).mean()>.97; return S
def classes(P,L,ct):
    Q=P.copy(); Q[:,6]=0; c=Q.argmax(1); g=np.array(L['g']); k=(g=='C')&(P[:,6]>=ct); return ''.join('C' if a else CL[b] for a,b in zip(k,c))
def lst(L,cl): return [[L['top'][i],L['bot'][i],cl[i],L['hd'][i],L['gs'][i],L['rho'][i],0] for i in range(len(cl)-1,-1,-1)]
if __name__=='__main__':
    R=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); B=lambda r:np.concatenate([r['W'],r['S']],1); PP=[None]*len(R)
    for f in range(5):
        G=fit(np.concatenate([B(r) for r,a in zip(R,F) if a!=f]),np.concatenate([r['o'] for r,a in zip(R,F) if a!=f]),8,1e-2)
        for i,r in enumerate(R):
            if F[i]==f: PP[i]=layered(r,G)
    O=[feats(obs(r['p']),r['p']['hs']) for r in R]; s0=lambda ls:' '.join(f"{c}{100*np.mean([g==c for l in ls for g in l]):.0f}" for c in CL)
    print('pits',s0([grid(obs(r['p']),r['p']['hs']) for r in R]))
    for ct in (0,.05,.1,.15,.2,.3,2):
        M=[lst(r['L'],classes(P,r['L'],ct)) for r,P in zip(R,PP)]; g=[grid(m,m[-1][1]) for m in M]; E=[feats(m,m[-1][1]) for m in M]
        print(ct,'match %.3f'%np.mean([np.mean([sim(CL[a],b) for a,b in zip(r['o'],x)]) for r,x in zip(R,g)]),*[f"{k} right {np.mean([a[k]==b[k] for a,b in zip(O,E)]):.2f} pit {np.mean([a[k] for a in O]):.2f} model {np.mean([a[k] for a in E]):.2f}" for k in('crust','base')],s0(g))
        for nm,f in (('  weak list from new types',lambda m:weak(m)),):
            h=[(hit(c,f(m),r['p']['hs']/m[-1][1],r['p']['hs']),cover(f(m),r['p']['hs']/m[-1][1],r['p']['hs'])) for r,m in zip(R,M) for c in r['c']]; print(nm,'found %.3f covered %.3f'%tuple(np.mean(h,0)))
