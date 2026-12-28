import json,os,numpy as np,collections as C
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3')]; R=[]
for d in('v4','v4b','r2c','r2s','r2a','r2n'):
    for f in os.listdir('eo/'+d) if os.path.isdir('eo/'+d) else []:
        if not f.endswith('.json'): continue
        x=json.load(open(f'eo/{d}/{f}')); p=P.get(x['id'])
        if p and not x['stopped'] and x['H']>10 and p.get('sl') is not None: R.append((p,x['H']))
print(len(R)); G={'coast':['BC coast'],'BC interior':['BC interior'],'Rockies':['Rockies'],'west Canada':['BC coast','BC interior','Rockies'],'Scandinavia':['Scandinavia'],'Alps':['Alps etc'],'South':['South'],'Alaska':['Alaska'],'Iceland':['Iceland'],'all':None}; rng=np.random.default_rng(0)
for g,k in G.items():
    q=[(p,h) for p,h in R if not k or p['reg'] in k]; y=np.log([p['hs']/h for p,h in q]); c=np.log(np.cos(np.radians([p['sl'] for p,_ in q]))); a=np.radians([p['asp'] for p,_ in q]); ns=np.array([0 if p.get('flat') else (-1 if p['S'] else 1) for p,_ in q]); st=np.array([float(p.get('flat',False)) for p,_ in q])
    X=[np.ones(len(q)),c,ns*np.cos(a),np.sin(a)*(ns!=0),[p['el']/1000 for p,_ in q],[p['m']%12 if not p['S'] else p['m']-6 for p,_ in q],np.log([h for _,h in q]),[p['lat']/10 for p,_ in q]]
    if not k: X+=[[float(p['reg']==r) for p,_ in q] for r in('BC coast','BC interior','Rockies','Scandinavia','Alps etc','South','Iceland')]
    X=np.stack([np.array(x,float) for x in X],1)
    def f(i):
        w=np.ones(len(i))
        for _ in range(15): b=np.linalg.lstsq(X[i]*w[:,None],y[i]*w,rcond=None)[0]; r=abs(y[i]-X[i]@b); w=np.sqrt(np.minimum(1,.3/np.maximum(r,1e-6)))
        return b[1]
    n=len(q); b=f(np.arange(n)); cell=np.array([p['cell'] for p,_ in q]); u=sorted(set(cell)); I={z:np.where(cell==z)[0] for z in u}; B=[f(np.concatenate([I[z] for z in rng.choice(u,len(u))])) for _ in range(200)]
    sl=np.array([p['sl'] for p,_ in q]); print(g.ljust(12),n,'power %.2f (%.2f to %.2f)'%(b,*np.percentile(B,[2.5,97.5])),'slope med %.0f'%np.median(sl),'over 30: %d'%(sl>30).sum())
