import json,os,numpy as np
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3','n3')]; R=[]
for f in('d1.json','n1.json'):
    for r in json.load(open(f)):
        for d in('v4','v4b','r2c','r2s','r2a','r2n','n3'):
            x=f'eo/{d}/{r["id"]}.json'
            if os.path.exists(x): e=json.load(open(x)); break
        R.append((P[r['id']],np.log(r['H']*r['by']/P[r['id']]['hs']),e['above'],e['src'][0],e['sum']))
G={'Scand':lambda p:p['c'] in('SE','NO','FI'),'NZ':lambda p:p['c']=='NZ','N Spain':lambda p:p['c']=='ES' and p['lon']<-3,'Bulgaria':lambda p:p['c']=='BG','Tatras':lambda p:p['reg']=='Tatras','Austria':lambda p:p['c']=='AT','Alps not Austria':lambda p:p['reg']=='Alps' and p['c']!='AT' or p['c'] in('CH','FR') and p['lon']>5,'Pyrenees':lambda p:p['reg']=='Pyrenees','Iceland':lambda p:p['reg']=='Iceland','Andes':lambda p:p['c'] in('AR','CL')}
for g,f in G.items():
    q=[(l,a,s) for p,l,a,m,s in R if f(p)]
    if len(q)<8: continue
    l,a,s=map(np.array,zip(*q)); o=[]
    for lo,hi in((-900,0),(0,200),(200,400),(400,700),(700,1500)):
        m=(a>=lo)&(a<hi); o.append(f'{lo}:{m.sum()}/{100*(np.exp(np.median(l[m]))-1):+.0f}' if m.sum()>5 else f'{lo}:{m.sum()}')
    print(g.ljust(16),len(l),'lean %+.0f above med %.0f'%(100*(np.exp(np.median(l))-1),np.median(a)),' '.join(o))
