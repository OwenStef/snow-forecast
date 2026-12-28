import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *
R=[]
for s,d,f in(('snx','r9/snx','e-snx'),('tw','r8/tw','x'),('tv','r8/tv','g-tv'),('wlock','r7/wlock','g-wlock'),('ext','r7/ext','g-ext')):
    P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
    if f=='x':
        import os; f='e-tw'
        if not os.path.exists('/tmp/w/e-tw.json'): os.system('cd /tmp/w; node final.mjs tw r8/tw e-tw.json')
    O={o['id']:o for o in json.load(open(f'/tmp/w/{f}.json'))}
    for i,p in P.items():
        if p['m'] not in(3,4) and s!='snx': continue
        k='0' if p.get('sl')==0 else '1'
        if i not in O or k not in O[i] or len(p['L'])<5: continue
        q=json.load(open(f'/tmp/w/{d}/{i}.json'))['prof'][k];h=np.array(q['h']);H=h[-1];j=np.minimum(np.searchsorted(h,H*(1-Z)),len(h)-1);T=np.array(q['T'])[-len(h):]
        R.append(dict(s=s,m=p['m'],p=p,o=np.array(list(grid(obs(p),p['hs']))),k=np.array(list(O[i][k]['k'])),g=np.array([sg(q['g'][x]) for x in j]),T=T[j],w=np.array(q['lwc'])[j],code=np.array(q['g'])[j],rho=np.array(q['rho'])[j]))
if __name__=='__main__':
    S=lambda a,b:np.mean([sim(x,y) for x,y in zip(a,b)])
    for n,f in(('snx dec-feb',lambda r:r['s']=='snx' and r['m'] in(12,1,2)),('snx mar',lambda r:r['s']=='snx' and r['m']==3),('snx apr',lambda r:r['s']=='snx' and r['m']==4),('pits mar',lambda r:r['s']!='snx' and r['m']==3),('pits apr',lambda r:r['s']!='snx' and r['m']==4)):
        Q=[r for r in R if f(r)];sh=lambda k:' '.join(f"{c}{np.mean(np.concatenate([r[k] for r in Q])==c)*100:.0f}" for c in 'NRXFDSCM')
        print(f'{n:12s}{len(Q):4d} types now {np.mean([S(r["k"],r["o"]) for r in Q]):.3f} raw model {np.mean([S(r["g"],r["o"]) for r in Q]):.3f}\n   seen {sh("o")}\n   ours {sh("k")}\n   raw  {sh("g")}')
        for th in(-.3,-.05): 
            for nm,c in(('M or C raw & warm',lambda r:np.isin(r['g'],['M','C'])&(r['T']>=th)),('wet',lambda r:(r['w']>.3)&(r['T']>=th)),('M raw',lambda r:r['g']=='M'),('M/C raw, pit mostly 0C',lambda r:np.isin(r['g'],['M','C'])&(np.mean(r['T']>=th)>.6)),('all when mostly 0C',lambda r:np.full(100,np.mean(r['T']>=th)>.6))):
                print(f'     {nm} {th}: {np.mean([S(np.where(c(r)&(r["k"]!="C"),"M",r["k"]),r["o"]) for r in Q]):.3f} share {np.mean([c(r).mean() for r in Q]):.2f}')
