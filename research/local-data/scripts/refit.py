# layer-naming step outside the western US: as the page does it, simple rules, and refits judged with whole map squares left out
import sys,json,os; sys.path.insert(0,'/tmp/w/lp'); from learn import *; from prof import classes,lst,snowi; import zlib,warnings; warnings.filterwarnings('ignore')
P={}; [P.update({p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}) for s in('edev','edev2')]; R=[]
for d in('eo/v4','eo/v4b'):
    if not os.path.isdir('/tmp/w/'+d): continue
    for f in sorted(os.listdir('/tmp/w/'+d)):
        if not f.endswith('.json'): continue
        x=json.load(open(f'/tmp/w/{d}/{f}')); q=x['raw']; p=P[x['id']]
        if x['stopped'] or not q or len(q['h'])<3 or q['h'][-1]<10 or 'g' not in q: continue
        L=lay(q); S,j=snow(L,Z); q['lw']=(q.get('lwc') or [0]*len(q['h']))
        R.append(dict(p=p,o=np.array([CL.index(g) for g in grid(obs(p),p['hs'])]),S=S,j=j,L=L,q=q,page=x['L'],H=x['H'],lw=np.array(q['lw'][:len(q['h'])],float)))
def where2(r,z,mode):
    p=r['p']; H=r['L']['H']; d=dt.date.fromisoformat(p['t'][:10]); s0=dt.date(p['y'],4,1) if p['S'] else dt.date(p['y'],10,1); s=(d-s0).days/100; a=np.radians(p['asp']); o=np.ones_like(z); ns=np.cos(a)*(-1 if p['S'] else 1)
    T=np.array(r['q']['T'],float); base=[o,z,z*z,z**3,np.log1p(z*H/20),np.log1p((1-z)*H/20),o*s,z*s,o*ns,z*ns,o*np.sin(a)]
    if mode=='climate': base+=[o*np.log1p(H/50),o*r['clim'][0],z*r['clim'][0],o*r['clim'][1]]
    return np.stack(base,1)
import glob
for r in R:
    f='/tmp/w/ein/edev/%s.json'%r['p']['id']; f=f if os.path.exists(f) else f.replace('edev','edev2'); d=json.load(open(f)); w=d['raw']; e=int((np.datetime64(r['p']['t'][:10])-np.datetime64(w['t0'],'ms')).astype('timedelta64[h]').astype(int)); t=np.array(w['ta'][:e])-6.5*(r['p']['el']-w['elev'])/1000; r['clim']=(t[-24*60:].mean()/10,np.maximum(0,t[-24*30:]).sum()/24/30)
F=np.array([zlib.crc32((r['p']['cell']+'x').encode())%5 for r in R]); reg=np.array([r['p']['reg'] for r in R]); print(len(R),'pits')
def rep(n,g): # g: list of class arrays on the grid
    m=np.array([np.mean([sim(CL[a],b) for a,b in zip(r['o'],x)]) for r,x in zip(R,g)]); sh=lambda G:' '.join(f'{c}{100*np.mean([[k==c for k in x] for x in G]):.0f}' for c in CL)
    print(n.ljust(24),'all %.3f'%m.mean(),' '.join(f'{k[:8]} {m[reg==k].mean():.3f}' for k,c in C.Counter(reg).most_common() if c>15),'|',sh(g)); return m
O=[[CL[a] for a in r['o']] for r in R]; print('pits have',' '.join(f'{c}{100*np.mean([[k==c for k in x] for x in O]):.0f}' for c in CL))
page=[grid(r['page'],r['H']) for r in R]; rep('page',page); rep('SNOWPACK itself',[[r['L']['g'][j] for j in r['j']] for r in R])
def thick(r,x,cm): # a crust thicker than cm is a refrozen layer
    x=list(x); H=r['H']; i=0
    while i<100:
        k=i
        while k<100 and x[k]==x[i]: k+=1
        if x[i]=='C' and (k-i)*H/100>cm: x[i:k]=['M']*(k-i)
        i=k
    return x
for cm in(3,6,10): rep(f'thick crust over {cm} is M',[thick(r,x,cm) for r,x in zip(R,page)])
def cv(mode,l2):
    X=[np.concatenate([where2(r,Z,mode),r['S'],np.minimum(r['lw'][r['j']],8)[:,None]/4],1) for r in R]; out=[None]*len(R)
    for f in range(5):
        tr=[i for i in range(len(R)) if F[i]!=f]; G=fit(np.concatenate([X[i] for i in tr]),np.concatenate([R[i]['o'] for i in tr]),8,l2)
        for i in range(len(R)):
            if F[i]==f: p=prob(G,X[i]); own=np.array(R[i]['L']['g'])[R[i]['j']]; q=p.copy(); q[:,6]=0; out[i]=['C' if a=='C' and b>=.12 else CL[c] for a,b,c in zip(own,p[:,6],q.argmax(1))]
    return out
if len(sys.argv)==2:
    for m in('plain','climate'):
        for l in(1e-2,3e-2): rep(f'refit {m} {l}',cv(m,l))
if len(sys.argv)>2:
    def cvx(X,l2,own=True):
        out=[None]*len(R)
        for f in range(5):
            tr=[i for i in range(len(R)) if F[i]!=f]; G=fit(np.concatenate([X[i][::2] for i in tr]),np.concatenate([R[i]['o'][::2] for i in tr]),8,l2)
            for i in range(len(R)):
                if F[i]==f: p=prob(G,X[i]); out[i]=[CL[c] for c in p.argmax(1)]
        return out
    W=[where2(r,Z,'climate') for r in R]; rep('place+climate only',cvx(W,1e-2)); rep('snow model only',cvx([r['S'] for r in R],1e-2))
    # wind and warmth history as extra inputs
