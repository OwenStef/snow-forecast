import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *
import math
P={p['id']:p for p in json.load(open('/tmp/w/snx.json'))};O={o['id']:o for o in json.load(open('/tmp/w/e-snx.json')) if '0' in o};rnd=np.random.default_rng(1)
st=lambda H:1+(min(1.35,max(1,math.exp(.066-.3*math.log(max(H,5)/100))))-1)*min(1,max(0,(H-10)/20))
def hh(p):
    H=p['hs'];h=np.full(N,np.nan)
    for l in obs(p): h[(Z*H>=l[0])&(Z*H<l[1])]=l[3]
    return h
base=lambda g:np.isin(np.array(list(g))[Z>=.75],['F','D']).mean()>=.5
R=[];ids=list(P)
def cmp(H,k,h,p):
    o=grid(obs(p),p['hs']);hd=hh(p);top=Z*p['hs']<100;return [abs(H/p['hs']-1),H/p['hs']-1,np.mean([sim(a,b) for a,b in zip(k,o)]),np.nanmean(abs(np.array(h)-hd)),float(('C' in np.array(list(k))[top])==('C' in np.array(list(o))[top])),float(base(k)==base(o)),float('C' in np.array(list(o))[top]),float(base(o))]
r=np.random.default_rng(3);G=[]
for i in ids:
    p=P[i]
    if i not in O: continue
    q=O[i]['1' if p['sl']>0 else '0'];x=json.load(open(f'/tmp/w/r9/snx/{i}.json'))['prof']['1' if p['sl']>0 else '0'];h=np.array(x['h']);w=(np.diff(np.r_[0,h])*np.array(x['rho'][:len(h)])).sum()/h[-1]
    d=p['rho'];t=sum(a-b for a,b,_ in d);ro=sum((a-b)*v for a,b,v in d)/t if t>.7*p['hs'] else np.nan
    R.append(cmp(q['H']*st(q['H']),q['k'],q['h'],p)+[w/ro-1,q['H']/p['hs']-1,ro,w]);c=[j for j in ids if P[j]['y']!=p['y'] and P[j]['r']==p['r'] and abs(P[j]['m']-p['m'])<=1] or [j for j in ids if P[j]['y']!=p['y'] and abs(P[j]['m']-p['m'])<=1]
    g=P[c[r.integers(len(c))]];G.append(cmp(g['hs'],grid(obs(g),g['hs']),hh(g),p))
R,G=np.array(R),np.array(G);S=np.array([P[i]['site'] for i in ids if i in O]);W=np.array([P[i]['place'] for i in ids if i in O]);M=np.array([P[i]['m'] for i in ids if i in O]);U=list(set(S))
def ci(v,f):
    b=[];I={u:np.where(S==u)[0] for u in U}
    for _ in range(800): k=np.concatenate([I[U[j]] for j in rnd.integers(0,len(U),len(U))]);b.append(f(v[k]))
    return f'{f(v):.3f} ({np.percentile(b,2.5):.3f} to {np.percentile(b,97.5):.3f})'
n='depth miss|depth bias|types|hardness|crust|base'.split('|');F=[np.nanmedian]*2+[np.nanmean]*4
print(len(R),'pits',len(U),'sites')
for k,(a,f) in enumerate(zip(n,F)): print(f'{a:12s} model {ci(R[:,k],f)}  another winter {f(G[:,k]):.3f}')
print('always crust',max(R[:,6].mean(),1-R[:,6].mean()),'always base',max(R[:,7].mean(),1-R[:,7].mean()));print('density bias',ci(R[:,8],np.nanmedian),'real',np.nanmedian(R[:,10]),'model',np.nanmedian(R[:,11]),'raw depth bias',ci(R[:,9],np.nanmedian))
for n_,v in(('place',W),('month',M)):
    for u in sorted(set(v)): m=v==u;print(f'  {u!s:28s}{m.sum():4d} depth {np.median(R[m,0]):.2f} {np.median(R[m,1]):+.2f} types {R[m,2].mean():.2f} base {R[m,5].mean():.2f} density {np.nanmedian(R[m,8]):+.2f}')
