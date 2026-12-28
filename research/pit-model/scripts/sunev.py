# which sun on slopes fits south and west pits best: the naming step refitted each time with whole stations left out
import sys; sys.path.insert(0,'/tmp/w/py'); from prof import *; import zlib
base=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); SW=lambda r:135<=r['p']['asp']<=270
def flat(R):
    o=[]
    for r in R:
        x=json.load(open(next(f for f in(f"/tmp/w/r4/dev/{r['p']['id']}.json",f"/tmp/w/r4/train2/{r['p']['id']}.json") if os.path.exists(f)))); q=x['prof']['0']; L=lay(q)
        if len(q['h'])<3 or q['h'][-1]<10: continue
        o.append({**r,'q':q,'L':L,'S':snow(L,Z)[0],'W':where(r['p'],Z,L['H'])})
    return o
def cv(n,R,keep=None):
    F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); B=lambda r:np.concatenate([r['W'],r['S']],1); a={}
    for f in range(5):
        G=fit(np.concatenate([B(r) for r,k in zip(R,F) if k!=f]),np.concatenate([r['o'] for r,k in zip(R,F) if k!=f]),8,1e-2)
        for r,k in zip(R,F):
            if k==f: m=lst(r['L'],classes(layered(r,G),r['L'],.07)); g=grid(m,m[-1][1]); a[r['p']['id']]=(np.mean([sim(CL[u],v) for u,v in zip(r['o'],g)]),SW(r),(r['L']['H']-r['p']['hs'])/r['p']['hs'],r['st'],r['L']['H'])
    s=[v for v in a.values() if v[1]]; print(f"{n:12s} south+west match {np.mean([v[0] for v in s]):.3f} n{len(s)} depth bias {np.median([v[2] for v in s]):+.2f} typical {np.median([abs(v[2]) for v in s]):.2f} | the rest {np.mean([v[0] for v in a.values() if not v[1]]):.3f}",flush=True); return a
v=sys.argv[1]
if v=='base': cv('as now',base)
elif v=='flat': fl={r['p']['id']:r for r in flat([r for r in base if SW(r)])}; cv('flat',[fl.get(r['p']['id'],r) for r in base])
else: x={r['p']['id']:r for r in load([('sun','/tmp/w/r5/'+v)])}; print(v,len(x)); cv(v,[x.get(r['p']['id'],r) if SW(r) else r for r in base])
