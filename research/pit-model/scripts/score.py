import json,glob,sys,os,numpy as np,collections as C
HD={'F-':.8,'F':1,'F+':1.3,'4F-':1.7,'4F':2,'4F+':2.3,'1F-':2.7,'1F':3,'1F+':3.3,'P-':3.7,'P':4,'P+':4.3,'K-':4.7,'K':5,'K+':5.3,'I':6}
def og(g):
    if g in('FCxr',): return 'X'
    if g in('MFcr',) or g[:2]=='IF': return 'C'
    if g=='RGxf': return 'X'
    return {'PP':'N','DF':'N','RG':'R','FC':'F','DH':'D','SH':'S','MF':'M'}.get(g[:2],'R')
def sg(c):
    c=int(c); a,b=c//100,c%10
    if a==7: return 'C' if b==2 else 'M'
    return {1:'N',2:'N',3:'R',4:'F',5:'D',6:'S',8:'C',9:'X',0:'N'}[a]
PW='FDS'
SIM={}
for a,b,v in [('X','R',.6),('X','F',.7),('F','D',.7),('F','S',.6),('D','S',.6),('C','M',.7),('N','R',.5),('N','F',.2),('X','D',.4)]: SIM[a,b]=SIM[b,a]=v
def sim(a,b): return 1. if a==b else SIM.get((a,b),0.)
def obs(p):
    "layers as (top depth, bottom depth, class, hardness) from the surface"
    return [(l['d'],l['d']+l['h'],og(l['g']),HD.get(l['hd'] or l['hb'] or '',np.nan)) for l in p['L']]
def mod(q,cos):
    h=np.array([x for x in q['h']],float); 
    if len(h)==0 or 'g' not in q or 'hard' not in q: return []
    g=[sg(x) for x in q['g']][:len(h)]; hd=[abs(x) for x in q.get('hard',[np.nan]*len(h))]
    H=h[-1]; bot=np.concatenate([[0],h[:-1]]); L=[]
    for i in range(len(h)-1,-1,-1):
        L.append([ (H-h[i]), (H-bot[i]), g[i], hd[i], q['gs'][i], q['rho'][i], 0])
    return L
def merge(L): # neighbours of one class and like hardness become one layer
    out=[]
    for l in L:
        if out and out[-1][2]==l[2] and abs(out[-1][3]-l[3])<.6: 
            t=out[-1]; a,b=t[1]-t[0],l[1]-l[0]
            for k in(3,4,5): t[k]=(t[k]*a+l[k]*b)/(a+b)
            t[1]=l[1]
        else: out.append(list(l))
    return out
def weak0(L,n=4):
    """The model's list of buried weak layers: persistent grains, soft, with harder snow above, best first."""
    M=merge(L); H=M[-1][1] if M else 0; c=[]
    for i,l in enumerate(M):
        if l[2] in PW and i and l[0]>=8 and (l[3]<=2.6 or l[2]=='S'):
            up=max(x[3] for x in M[max(0,i-3):i]); s=(up-l[3])+ .5*min(l[4],3)+(1.5 if l[2]=='S' else .5 if l[2]=='D' else 0)
            c.append((s,l[0],l[1],l[2]))
    c.sort(reverse=True); return c[:n]
def weak(L,n=2):
    "what the page lists: neighbours up to 2 cm apart join into one entry of at most 25 cm, the clearest two are shown"
    W=[]
    for w in weak0(L,99):
        t=next((x for x in W if w[1]<=x[2]+2 and w[2]>=x[1]-2 and max(w[2],x[2])-min(w[1],x[1])<=25),None)
        if t: t[1]=min(t[1],w[1]); t[2]=max(t[2],w[2])
        else: W.append(list(w))
    return W[:n]
def conc(p):
    O=obs(p); out=[]
    F=[]
    for t in p['X']:
        try: d=float(t.get('depthTop'))
        except: continue
        s=(t.get('testScore') or '')
        if t['k']=='ExtColumnTest' and s.startswith('ECTX'): continue
        F.append(d)
    for l,raw in zip(O,p['L']):
        if l[2] in PW and l[0]>=8 and (raw['loc'] or any(l[0]-1<=d<=l[1]+1 for d in F)): out.append(l)
    return out
def grid(L,H,n=100):
    z=(np.arange(n)+.5)/n*H; r=[]
    j=0
    for x in z:
        while j<len(L)-1 and L[j][1]<=x: j+=1
        r.append(L[j][2])
    return r
def agree(A,HA,B,HB):
    a,b=grid(A,HA),grid(B,HB); return np.mean([sim(x,y) for x,y in zip(a,b)])
def hit(cl,W,k,H):
    tol=max(10,.1*H); return any(w[1]*k-tol<=cl[1] and w[2]*k+tol>=cl[0] for w in W)
def cover(W,k,H):
    z=np.linspace(8,H,200); tol=max(10,.1*H); return np.mean([any(w[1]*k-tol<=x<=w[2]*k+tol for w in W) for x in z])
def feats(L,H):
    g=grid(L,H); top=[l for l in L if l[0]<100]; return dict(crust=any(l[2]=='C' for l in top if l[1]-l[0]>.2 or l[2]=='C'),base=np.mean([x in 'FD' for x in g[75:]])>=.5,pers=np.mean([x in PW for x in g]))
if __name__=='__main__':
    for d in sys.argv[2:]:
        P={p['id']:p for p in json.load(open(f'/tmp/w/{sys.argv[1]}.json'))}
        R=[json.load(open(f)) for f in glob.glob(d+'/*.json')]; T=C.defaultdict(list)
        for r in R:
            p=P[r['id']]; 
            if '1' not in r['prof'] or r.get('stopped'): T['fail'].append(1); continue
            O=obs(p); HO=p['hs']; M=mod(r['prof']['1'],0)
            if not M or M[-1][1]<10: T['nosnow'].append(1); T['dh'].append(-HO); continue
            H=M[-1][1]; T['dh'].append(H-HO); T['rel'].append(abs(H-HO)/HO); T['agree'].append(agree(O,HO,M,H)); k=HO/H; W=weak(M)
            for c in conc(p): T['hit'].append(hit(c,W,k,HO)); T['cov'].append(cover(W,k,HO)); T['type'].append(c[2])
            a,b=feats(O,HO),feats(M,H)
            T['crO'].append(a['crust']); T['crM'].append(b['crust']); T['bO'].append(a['base']); T['bM'].append(b['base']); T['pO'].append(a['pers']); T['pM'].append(b['pers'])
            for q,n in(('0','flat'),('3' if '3' in r['prof'] else '2','opp')):
                m=mod(r['prof'][q],0) if q in r['prof'] else []
                if m: T[n].append(T['agree'][-1]-agree(O,HO,m,m[-1][1]))
        f=lambda k:np.mean(T[k]) if T[k] else np.nan
        acc=lambda a,b:np.mean(np.array(T[a])==np.array(T[b]))
        print(f"{os.path.basename(d):14s} n{len(R)} fail{len(T['fail'])} nosnow{len(T['nosnow'])} | depth med miss {np.median(np.abs(T['dh'])):.0f}cm rel {np.median(T['rel']):.2f} bias {np.median(T['dh']):+.0f} | match {f('agree'):.3f} vs flat {f('flat'):+.3f} vs opp {f('opp'):+.3f} | weak hit {f('hit'):.2f} chance {f('cov'):.2f} (n{len(T['hit'])}) | crust acc {acc('crO','crM'):.2f} obs {f('crO'):.2f} mod {f('crM'):.2f} | base acc {acc('bO','bM'):.2f} obs {f('bO'):.2f} mod {f('bM'):.2f} | pers share obs {f('pO'):.2f} mod {f('pM'):.2f}")
