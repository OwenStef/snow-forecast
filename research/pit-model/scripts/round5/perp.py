import json,glob,os,numpy as np
R=[]
def st(H):
    H=np.maximum(H,5); f=np.clip(np.exp(.066-.3*np.log(H/100)),1,1.35); return 1+(f-1)*np.clip((H-10)/20,0,1)
for s in('dev','train2','ext','wsub','wlock'):
    P={str(p['id']):p for p in json.load(open(f'/tmp/w/{s}.json'))}
    for f in glob.glob(f'/tmp/w/r7/{s}/*.json'):
        x=json.load(open(f)); q=x['prof'].get('1'); p=P[os.path.basename(f)[:-5]]
        if x['stopped'] or not q or not len(q['h']) or q['h'][-1]<5: continue
        R.append((s,p['hs'],q['h'][-1],p['sl'],p['asp'],p['el'],p['st'][0][1],max(l['d']+l['h'] for l in p['L'])/p['hs']>.85,len(p['L'])>=5,x['prof']['0']['h'][-1] if x['prof'].get('0') and x['prof']['0']['h'] else np.nan,p['m']))
s=np.array([r[0] for r in R]); hs,H,sl,asp,el=[np.array([r[i] for r in R],float) for i in(1,2,3,4,5)]; g=np.array([r[6] for r in R]); ok=np.array([r[7] and r[8] for r in R]); fl=np.array([r[9] for r in R]); m=np.array([r[10] for r in R])
c=np.cos(np.radians(sl)); lk=s=='wlock'; tn=~lk
def t(n,h,G,k): e=G[k]/h[k]-1; print(f'{n:34s} n{k.sum()} miss {np.median(abs(e)):.3f} mean {np.minimum(1,abs(e)).mean():.3f} bias {np.median(e):+.3f}')
for nm,k in(('locked',lk&ok&(sl>=15)&(sl<=45)),('tuning',tn&ok)):
    for a,h in(('as written',hs),('all perpendicular -> vertical',hs/c)):
        for b,G in(('raw',H),('stretched',H*st(H))): t(f'{nm} {a} {b}',h,G,k)
for lo,hi in((0,15),(15,22),(22,27),(27,32),(32,36),(36,41),(41,50)):
    k=(sl>=lo)&(sl<hi)&ok
    if k.sum()>9: print(f'slope {lo}-{hi} n{k.sum()} median pit/model {np.median(hs[k]/H[k]):.3f} cos {np.median(c[k]):.3f} pit/flat {np.nanmedian(hs[k]/fl[k]):.3f}')
def reg(k,extra=[]):
    X=np.c_[np.ones(k.sum()),np.log(c[k]),np.log(H[k]/100),*[e[k] for e in extra]]; y=np.clip(np.log(hs[k]/H[k]),-1.2,1.2); G=g[k]; f=lambda i:np.linalg.lstsq(X[i],y[i],rcond=None)[0][1]
    U=sorted(set(G)); I={u:np.where(G==u)[0] for u in U}; r=np.random.default_rng(0); B=[f(np.concatenate([I[U[j]] for j in r.integers(0,len(U),len(U))])) for _ in range(400)]; return f(np.arange(len(y))),np.percentile(B,[2.5,97.5])
E1=[np.cos(np.radians(asp)),np.sin(np.radians(asp)),(el-2800)/500,(m%12)/5]
print('exponent on cos: 1 = perpendicular, 0 = vertical'); 
for n,k in dict(all=ok,slope15_45=ok&(sl>=15)&(sl<=45),north=ok&((asp<=45)|(asp>=315)),south=ok&(asp>=135)&(asp<=225)).items(): print(n,k.sum(),reg(k,E1))
