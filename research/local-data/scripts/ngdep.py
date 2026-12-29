import json,glob,os,numpy as np
from math import erf
P={p['id']:p for s in('n3','ng') for p in json.load(open(s+'.json'))}; st=lambda H:H
B={r['id']:r['by'] for r in json.load(open('n1.json'))}
def ours(d,i):
    f=f'eo/{d}/{i}.json'
    if not os.path.exists(f): return
    e=json.load(open(f)); return None if e['stopped'] or not e['H'] else e['H']
A=[]
r1=json.load(open('n1.json')); xs=np.array([r['H'] for r in r1]); by=np.array([r['by'] for r in r1]); o=np.argsort(xs)
for p in P.values():
    if not p['id'].startswith('regobs'): continue
    g=p in () ; d='n3' if os.path.exists(f'eo/n3/{p["id"]}.json') else 'ng'; H=ours(d,p['id'])
    if H: A.append((np.log(p['hs']/(H*np.interp(H,xs[o],by[o]))),d=='n3',p['lat']))
A=np.array(A); g=A[:,1]==1; print(len(A),'ground',g.sum(),'median pit/ours ground %.2f, stopped short, dug part %.2f'%(np.exp(np.median(A[g,0])),np.exp(np.median(A[~g,0]))))
# weighted Kaplan-Meier: true counts 4795 ground, 3434 not (dug part = lower limit)
w=np.where(g,4795/g.sum(),3434/max(1,(~g).sum())); o=np.argsort(A[:,0]); S=1; risk=w.sum()
for i in o:
    if g[i]: S*=1-w[i]/risk
    risk-=w[i]
    if S<=.5: print('median of true depth / ours %.2f'%np.exp(A[i,0])); break
