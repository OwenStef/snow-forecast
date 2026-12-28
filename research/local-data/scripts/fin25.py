import sys; src=open('fin24.py').read().split("idx=lambda")[0].replace("f24/","f25/").replace("2023,10,1","2024,10,1").replace("y=2023","y=2024")
exec(src)
idx=lambda d:min(ND-1,(dt.date.fromisoformat(d)-D0).days-1); C=json.load(open('f25/obs.json')); P=g('P.json'); S={}
for f in os.listdir('snd25'):
    for i,x in json.load(open('snd25/'+f)).items(): S[i,f[:-5]]=x.get('swe',-1)
R=[]
for p in P:
    if p['id'] not in C: continue
    d=load(p,None)
    if not d: continue
    a,b=swe2(d,'old',0,1,1,0),swe2(d,'share',.2,2,.5,0)*1.09
    bare=swe2(dict(d,x=d['raw'],h=0),'old',0,1,1,0)
    for t,v in C[p['id']].items():
        s=S.get((p['id'],t),-1)
        if s>=0: R.append((p['id'],v,bare[idx(t)],a[idx(t)],b[idx(t)],s,.7*b[idx(t)]+.3*s,d['T'][31:].mean()))
ids=np.array([r[0] for r in R]); A=np.array([r[1:] for r in R],float); v=A[:,0]; e=(A[:,1:6]-v[:,None])/v[:,None]; nm=['weather model alone','PRISM, old rule','PRISM, new rule','NOAA map','70/30 mix']
f=lambda x:(100*np.median(abs(x)),100*np.mean(np.minimum(1,abs(x)))); print(len(set(ids)),'courses',len(v),'surveys')
for k,n in enumerate(nm): print(f'{n:22s} miss %.1f mean %.1f lean %+.0f within third %.2f'%(*f(e[:,k]),100*np.median(e[:,k]),np.mean(abs(e[:,k])<1/3)))
u=list(set(ids)); rng=np.random.default_rng(0); I={i:np.where(ids==i)[0] for i in u}; B=[]
for _ in range(1000): q=np.concatenate([I[i] for i in rng.choice(u,len(u))]); x,y,z=f(e[q,4]),f(e[q,2]),f(e[q,1]); B.append((x[0]-y[0],x[1]-y[1],y[0]-z[0],y[1]-z[1]))
print('95% mix minus new rule (miss, mean); new minus old (miss, mean):',np.percentile(B,[2.5,97.5],axis=0).round(1).T.tolist())
