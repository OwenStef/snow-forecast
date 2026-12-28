# depth by region with the page's stretch, and whether a simple correction learned per region holds on squares left out
import json,zlib,numpy as np,collections as C
P={}; [P.update({p['id']:p for p in json.load(open(s+'.json'))}) for s in('edev','edev2','edev3','r2i')]
R=[(P[r['id']],r['H'],r['by']) for f in('c1.json','c2.json') for r in json.load(open(f)) if r['id'] in P]; f=lambda e:'miss %.0f mean %.0f lean %+.0f'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e))
for g,n in C.Counter(p['reg'] for p,_,_ in R).most_common():
    q=[z for z in R if z[0]['reg']==g]; hs=np.array([p['hs'] for p,_,_ in q]); H=np.array([h for _,h,_ in q]); B=np.array([h*b for _,h,b in q]); fo=np.array([zlib.crc32((p['cell']+'d').encode())%5 for p,_,_ in q]); L=np.log(B/hs); s=B.copy(); t=B.copy()
    for k in range(5):
        tr=fo!=k
        if tr.sum()>10 and (~tr).any(): s[~tr]=B[~tr]*np.exp(-np.median(L[tr])); A=np.c_[np.ones(tr.sum()),np.log(B[tr]/100)]; c=np.linalg.lstsq(A,np.log(hs[tr]/100),rcond=None)[0]; t[~tr]=100*np.exp(np.c_[np.ones((~tr).sum()),np.log(B[~tr]/100)]@c)
    m=np.median(hs); print(g.ljust(12),n,'raw',f((H-hs)/hs),'| page',f((B-hs)/hs),'| one scale',f((s-hs)/hs),'| line',f((t-hs)/hs),'| always %d cm'%m,f((m-hs)/hs))
print()
def tab(g,key):
    D=C.defaultdict(list); [D[key(p)].append((h*b-p['hs'])/p['hs']) for p,h,b in R if p['reg']==g]; print(g,' '.join(f'{k}:{len(v)}/{100*np.median(np.abs(v)):.0f}/{100*np.median(v):+.0f}' for k,v in sorted(D.items(),key=lambda z:str(z[0])) if len(v)>7))
for g in('Alps etc','South','Scandinavia','BC coast'): tab(g,lambda p:p['c']); tab(g,lambda p:p['m']); tab(g,lambda p:p['y']); tab(g,lambda p:f"{int(p['el']//500*500):04d}m"); tab(g,lambda p:'flat' if p.get('flat') else 'NESW'[int(((p['asp']+45)%360)//90)]); tab(g,lambda p:'hs%d'%(p['hs']//60*60))
for g in('Alps etc','South','Scandinavia','BC coast','BC interior','Rockies'): q=[(h*b,p['hs']) for p,h,b in R if p['reg']==g]; a=np.log(np.array(q)); print(g,'corr of log depth %.2f'%np.corrcoef(a.T)[0,1])
