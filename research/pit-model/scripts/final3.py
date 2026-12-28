# The one test run: every score in PROTOCOL.md. python3 -I final.py <set> <dir>
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
import random,re
from prof import lay,snowi,where,classes,lst
WT=np.array(json.load(open('/tmp/w/weights.json')))
from par3 import rule
class Lst(list): pass
def weak(M):
    out=[]
    for z in M.at:
        d=z*M[-1][1]; l=next((l for l in M if d<=l[1]),M[-1]); out.append([0,d,d,l[2]])
    return out
def rd(q,p,asp):
    m=Lst(rd0(q,p,asp)); m.at=rule(q) if m else []; return m
def rd0(q,p,asp):
    if len(q['h'])<3: return []
    L=lay(q); z=(L['top']+L['bot'])/2/L['H']; w=where({**p,'asp':asp or 0},z,L['H'])
    if asp is None: w[:,8:11]=0
    e=np.c_[np.ones(len(z)),w,snowi(L)]@WT; e=np.exp(e-e.max(1,keepdims=True)); return lst(L,classes(e/e.sum(1,keepdims=True),L,.07))
SET,D=sys.argv[1:3]; P={p['id']:p for p in json.load(open(f'/tmp/w/{SET}.json'))}; rows=[]; fail=0
def listed(O,W,k,H): # is each listed layer in the pit, and how often would the same thickness be at a random depth
    S=[l for l in O if l[2] in PW and l[0]>=8]; tol=max(10,.1*H); r=[]
    for w in W:
        t=(w[2]-w[1])*k; r.append((any(l[0]<=w[2]*k+tol and l[1]>=w[1]*k-tol for l in S),np.mean([any(l[0]<=a+t+tol and l[1]>=a-tol for l in S) for a in np.linspace(8,max(9,H-t),60)]),w[3]))
    return r
def one(p,M):
    O=obs(p); H=M[-1][1]; HO=p['hs']; k=HO/H; W=weak(M); a,b=feats(O,HO),feats(M,H)
    return dict(match=agree(O,HO,M,H),hits=[(hit(c,W,k,HO),cover(W,k,HO),c[2],any(w[3]==c[2] and hit(c,[w],k,HO) for w in W)) for c in conc(p)],lst=listed(O,W,k,HO),a=a,b=b,dh=H-HO)
for f in sorted(glob.glob(D+'/*.json')):
    r=json.load(open(f)); p=P[r['id']]
    if '1' not in r['prof'] or r.get('stopped'): fail+=1; continue
    M=rd(r['prof']['1'],p,p['asp'])
    if not M or M[-1][1]<10: rows.append((p,None)); continue
    x=one(p,M)
    for q,n in(('0','flat'),('2','opp')):
        m=rd(r['prof'][q],p,None if q=='0' else (p['asp']+180)%360) if q in r['prof'] else []
        if m and m[-1][1]>=10:
            y=one(p,m); x['v'+n]=x['match']-y['match']; x['h'+n]=y['hits']
    rows.append((p,x))
rnd=np.random.default_rng(1)
def ci(v,g): # 95% range, resampling whole stations because pits near one another are alike
    by=C.defaultdict(list); [by[a].append(b) for a,b in zip(g,v)]; K=list(by); S=np.array([sum(by[k]) for k in K],float); N=np.array([len(by[k]) for k in K])
    i=rnd.integers(0,len(K),(2000,len(K))); q=S[i].sum(1)/N[i].sum(1); return f"{np.mean(v):.3f} ({np.percentile(q,2.5):.3f} to {np.percentile(q,97.5):.3f}) n{len(v)}"
def table(name,R):
    n0=len(R); R=[(p,x) for p,x in R if x]; st=lambda p:p['st'][0][1]
    if len(R)<15: return
    H=[(h,st(p)) for p,x in R for h in x['hits']]; L=[(l,st(p)) for p,x in R for l in x['lst']]; g=[st(p) for p,x in R]
    print(f"\n== {name}: {n0} pits, {n0-len(R)} with no modeled snow, {len(set(g))} stations")
    dh=np.array([x['dh'] for p,x in R]); hs=np.array([p['hs'] for p,x in R]); print(f"depth miss {np.median(abs(dh)):.0f} cm, {np.median(abs(dh)/hs):.0%}, bias {np.median(dh):+.0f} cm; within 25% {np.mean(abs(dh)/hs<=.25):.0%}")
    print('match',ci([x['match'] for p,x in R],g)); 
    for n in('opp','flat'): V=[(x['v'+n],st(p)) for p,x in R if 'v'+n in x]; print(f'better than {n}',ci([v for v,_ in V],[s for _,s in V]),'share better',f"{np.mean([v>0 for v,_ in V]):.2f}")
    if H:
        gh=[s for _,s in H]; print('weak found',ci([h[0] for h,_ in H],gh),'random depths',f"{np.mean([h[1] for h,_ in H]):.3f}",'gain',ci([h[0]-h[1] for h,_ in H],gh),'same grain too',f"{np.mean([h[3] for h,_ in H]):.2f}")
        for t in 'FDS':
            Q=[(h,s) for h,s in H if h[2]==t]; 
            if len(Q)>5: print('  ',t,'found',ci([h[0] for h,_ in Q],[s for _,s in Q]),'random',f"{np.mean([h[1] for h,_ in Q]):.2f}",'named same',f"{np.mean([h[3] for h,_ in Q]):.2f}")
        for n in('opp','flat'):
            Q=[h for p,x in R for h in x.get('h'+n,[])]
            if Q: print('   if asked for',n,f"found {np.mean([h[0] for h in Q]):.3f} random {np.mean([h[1] for h in Q]):.3f}")
    if L: print('listed is in pit',ci([l[0] for l,_ in L],[s for _,s in L]),'random',f"{np.mean([l[1] for l,_ in L]):.3f}",'per pit',f"{len(L)/len(R):.2f}")
    for k in('crust','base'):
        a=np.array([x['a'][k] for p,x in R]); b=np.array([x['b'][k] for p,x in R]); print(k,'right',ci((a==b).astype(float),g),f"pits have {a.mean():.2f} model {b.mean():.2f} always-guess {max(a.mean(),1-a.mean()):.2f} | when pit has it, model has {b[a].mean() if a.any() else 0:.2f}; when not {b[~a].mean() if (~a).any() else 0:.2f}")
GH=[]
for p,x in rows:
    for c in conc(p):
        G=[(0,z*p['hs'],z*p['hs'],0) for z in(.5,.8)]; GH.append((hit(c,G,1,p['hs']),cover(G,1,p['hs']),p['st'][0][1],p['r'] in('WA','OR','CA')))
def paired():
    v=[];g=[]
    for p,x in rows:
        if x:
            for c,h in zip(conc(p),x['hits']):
                G=[(0,z*p['hs'],z*p['hs'],0) for z in(.5,.8)]; v.append(float(h[0])-float(hit(c,G,1,p['hs']))); g.append(p['st'][0][1])
    print('found, model less fixed guess',ci(v,g))
print('fixed guess found %.3f covered %.3f n%d'%(np.mean([a[0] for a in GH]),np.mean([a[1] for a in GH]),len(GH))); paired()
print(SET,D,len(rows),'scored',fail,'stopped early'); table('all',rows)
reg=lambda p:'Coast' if p['r'] in('WA','OR','CA') else 'Colorado' if p['r']=='CO' else 'Other interior'
if len(rows)>150:
    for r in('Coast','Colorado','Other interior'): table(r,[x for x in rows if reg(x[0])==r])
    for n,a in(('North (NW N NE)',(315,0,45)),('East',(90,)),('South (SE S SW)',(135,180,225)),('West',(270,))): table(n,[x for x in rows if x[0]['asp'] in a])
