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
page=[grid(r['page'],r['H']) for r in R]; rep('page',page)
from multiprocessing import Pool
W={m:[where2(r,Z,m) for r in R] for m in('plain','climate')}; k=slice(None,None,4)
def X(i,v):
    r=R[i]; S=r['S']; w=W['climate'][i]
    if v=='all': return np.concatenate([w,S],1)
    if v=='snow+warmth': return np.concatenate([w[:,[0,12,13,14]],S],1)
    if v=='place': return w
    if v=='cross': return np.concatenate([w,S,S[:,:8]*w[:,[14]],S[:,:8]*w[:,[6]]],1)
def job(a):
    v,l2,f=a; tr=[i for i in range(len(R)) if F[i]!=f]; te=[i for i in range(len(R)) if F[i]==f]
    G=fit(np.concatenate([X(i,v)[k] for i in tr]),np.concatenate([R[i]['o'][k] for i in tr]),8,l2); return [(i,prob(G,X(i,v))) for i in te]
def name(P,own,t): # the page's way: a modeled crust stays one when its chance is at least t
    q=P.copy(); q[:,6]=np.where(np.array(own)=='C',np.where(P[:,6]>=t,9,-1),-1); return [CL[c] for c in q.argmax(1)]
if __name__=='__main__':
    with Pool(2) as p: Q=p.map(job,[('all',1e-2,f) for f in range(5)],1)
    o=dict(x for q in Q for x in q); own=lambda i:np.array(R[i]['L']['g'])[R[i]['j']]
    CR=lambda g:any(c=='C' for c in g); pit=[CR([z for z,d in zip(O[i],(Z*R[i]['p']['hs'])) if d<100]) for i in range(len(R))]
    for t in(.05,.08,.12,.16,.2,.25,.3):
        g=[name(o[i],own(i),t) for i in range(len(R))]; rep(f'crust over {t}',g); m=[CR([z for z,d in zip(g[i],(Z*R[i]['H'])) if d<100]) for i in range(len(R))]; print('     crust in top meter: pits %.2f model %.2f right %.2f'%(np.mean(pit),np.mean(m),np.mean(np.array(pit)==np.array(m))))
    m=[CR([z for z,d in zip(page[i],(Z*R[i]['H'])) if d<100]) for i in range(len(R))]; print('page crust model %.2f right %.2f'%(np.mean(m),np.mean(np.array(pit)==np.array(m))))
    G=fit(np.concatenate([X(i,'all')[k] for i in range(len(R))]),np.concatenate([r['o'][k] for r in R]),8,1e-2); np.savez('fitG.npz',mu=G[0],sd=G[1],B=G[2]); print('saved',G[2].shape)
