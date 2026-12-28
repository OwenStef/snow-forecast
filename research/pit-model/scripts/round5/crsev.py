import json,glob,os,numpy as np
P={p['id']:p for p in json.load(open('/tmp/w/crs.json'))}; R=[]
for f in glob.glob('/tmp/w/r8/crs/*.json'):
    x=json.load(open(f)); q=x['prof']['0']; p=P[x['id']]
    if x['stopped']: continue
    R.append((p['hs'],q['h'][-1] if len(q['h']) else 1,bool(p['st']),p['m'],p['el'],p['r']))
hs=np.array([r[0] for r in R]);H=np.array([r[1] for r in R],float); st=np.array([r[2] for r in R]); m=np.array([r[3] for r in R])
def t(n,g,k=None):
    k=np.ones(len(hs),bool) if k is None else k; e=g[k]/hs[k]-1; print(f'{n:26s} n{k.sum()} miss {np.median(abs(e)):.3f} mean {np.minimum(1,abs(e)).mean():.3f} bias {np.median(e):+.3f}')
def c(H,a=.066,b=-.434): return H*np.exp(a+b*np.log(np.maximum(H,5)/100))
for n,k in dict(all=None,station=st,none=~st,dec_jan=(m==12)|(m==1),feb=m==2,mar_apr=(m==3)|(m==4),thin=H<60,mid=(H>=60)&(H<130),deep=H>=130).items():
    t(n+' model',H,k)
    for n2,a,b in(('full',.066,-.434),('half',.033,-.217),('const +5%',.05,0)): t('  '+n2,c(H,a,b),k)
l=np.log(H/100); y=np.log(hs/H); ok=(H>10); A=np.c_[np.ones(ok.sum()),l[ok]]; print('fit on surveys',np.linalg.lstsq(A,np.clip(y[ok],-1,1),rcond=None)[0])
print('--- raise only')
def u(H,b,top=1.35): return H*np.clip(np.exp(.066+b*np.log(np.maximum(H,5)/100)),1,top)
for n,k in dict(all=None,station=st,none=~st,thin=H<60,mid=(H>=60)&(H<130),deep=H>=130).items():
    t(n+' model',H,k)
    for b in(-.217,-.434): t(f'  raise {b}',u(H,b),k)
print('--- final')
def v(H): 
    f=np.clip(np.exp(.066-.3*np.log(np.maximum(H,5)/100)),1,1.35); return H*(1+(f-1)*np.clip((H-10)/20,0,1))
for n,k in dict(all=None,station=st,none=~st,thin=H<60).items(): t(n+' model',H,k); t('  final',v(H),k)
