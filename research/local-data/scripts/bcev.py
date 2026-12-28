import json,numpy as np,datetime as dt,sys
sys.path.insert(0,'py'); import ifs
P=json.load(open('bc/P.json'));N=[n for n in json.load(open('bc/N.json')) if n['el'] is not None]; P=[p for p in P if p['el'] is not None]; ND=158
def swev(p,t):
    s=0;o=np.empty(ND)
    for i in range(ND): s=max(s+p[i]*np.clip((2-t[i])/2,0,1)-max(0,t[i]),0); o[i]=s
    return o
def run(Y):
    D0=dt.date(Y,10,1);off=(D0-dt.date(2020,10,1)).days; days=[(D0+dt.timedelta(i)).isoformat() for i in range(ND+1)];di={d:i for i,d in enumerate(days)}
    def model(p):
        z=np.load(f"ifs/{ifs.idx(p['lat'],p['lon'])}.npz");a=off*24+8;T=z['temperature_2m'][a:a+ND*24].reshape(ND,24).mean(1);R=np.nan_to_num(z['precipitation'][a:a+ND*24]).reshape(ND,24).sum(1); return T-6.5*(p['el']-float(z['elev']))/1000,R
    S=[]
    for n in N:
        def env(d):
            v=np.array([d.get(x,np.nan) for x in days]); 
            if np.isnan(v).mean()>.15: return None
            v=np.interp(range(ND+1),np.where(~np.isnan(v))[0],v[~np.isnan(v)]); v=v-np.median(v[:3]); return np.maximum.accumulate(np.maximum(v,0))
        a,b=env(n['pc']),env(n['sw'])
        if a is None and b is None: continue
        if a is not None and a[-1]<50: a=None
        if a is None and b is None: continue
        tot=np.maximum(a if a is not None else 0,b if b is not None else 0); f=np.diff(tot); T,R=model(n)
        if a is None: # snow water alone misses the rain, so compare it with modeled snow only
            R=R*np.clip((2-T)/2,0,1)
        S.append((n['lat'],n['lon'],n['el'],f,np.cumsum(f),np.cumsum(R),a is not None))
    L=np.array([s[:3] for s in S]);F=np.array([s[3] for s in S]);CS=np.array([s[4] for s in S]);CM=np.array([s[5] for s in S]); rows=[]
    for i,p in enumerate(P):
        T,R=model(p);km=np.hypot((L[:,0]-p['lat'])*111.2,(L[:,1]-p['lon'])*111.2*np.cos(np.radians(p['lat'])));o={'A':swev(R,T)}
        for m in(0,10,25,50,100):
            ok=np.where(km>=m)[0];s=ok[np.argsort(km[ok])]
            n=s[:4];w=1/((km[n]+1)*(1+abs(L[n,2]-p['el'])/300));q=np.argsort(-w)[:3];n,w=n[q],w[q]; o[f'B{m}']=swev((w[:,None]*F[n]*np.exp(.04*(p['el']-L[n,2])/100)[:,None]).sum(0)/w.sum(),T)
            n=s[:6];w=1/((km[n]+10)*(1+abs(L[n,2]-p['el'])/400));a=(w[:,None]*np.log((CS[n]+30)/(CM[n]+30))).sum(0)/w.sum();o[f'C{m}']=swev(R*np.exp(np.exp(-km[n].min()/300)*a),T)
        for d,v in p['obs'].items():
            if d in di and v>=100: rows.append((i,v,km.min(),{k:x[min(ND-1,di[d]-1)] for k,x in o.items()}))
    v=np.array([r[1] for r in rows]);k0=np.array([r[2] for r in rows]);ids=np.array([r[0] for r in rows]);print(Y,'stations',len(S),'sites',len(set(ids)),'surveys',len(v),'nearest',np.median(k0).round())
    X={k:np.array([r[3][k] for r in rows]) for k in rows[0][3]}
    def st(k,j): e=(X[k][j]-v[j])/v[j]; return f"{k} {100*np.median(abs(e)):.0f}% (third {100*np.mean(abs(e)<1/3):.0f}%, lean {100*np.median(e):+.0f}%)"
    al=np.arange(len(v)); print('  ','  '.join(st(k,al) for k in X))
    for a,b in((0,10),(10,25),(25,50),(50,400)):
        j=np.where((k0>=a)&(k0<b))[0]
        if len(j)>8: print(f'   {a}-{b} km n{len(j)}','  '.join(st(k,j) for k in('A','B0','C0')))
    rng=np.random.default_rng(0);g=[np.where(ids==u)[0] for u in np.unique(ids)];d={k:[] for k in('B0','C0')}
    for _ in range(500):
        j=np.concatenate([g[x] for x in rng.integers(0,len(g),len(g))])
        for k in d: d[k].append(100*(np.median(abs(X[k][j]-v[j])/v[j])-np.median(abs(X['A'][j]-v[j])/v[j])))
    print('   minus A, 95%:',{k:np.percentile(x,[2.5,50,97.5]).round(1).tolist() for k,x in d.items()})
for y in map(int,sys.argv[1:]): run(y)
