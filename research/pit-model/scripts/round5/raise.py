import re
s=open('/tmp/w/py/bias.py').read().split("print('--- fitted')")[0]
exec('\n'.join(l for l in s.split('\n') if not l.startswith(('for s in(\'dev\',\'train2\',\'ext\',\'wsub\'): t','for lo','for m in','for r_','for a in'))))
hs=np.array([r[1] for r in R],float);H=np.array([r[2] for r in R],float);full=np.array([r[8]>.85 for r in R]);yr=np.array([r[3] for r in R])
def u(H,b,top=1.35): 
    f=np.clip(np.exp(.066+b*np.log(np.maximum(H,5)/100)),1,top); return H*(1+(f-1)*np.clip((H-10)/20,0,1))
def t2(n,G,k): e=G[k]/hs[k]-1; print(f'{n:28s} n{k.sum()} miss {np.median(abs(e)):.3f} mean {np.minimum(1,abs(e)).mean():.3f} bias {np.median(e):+.3f}')
for n,k in dict(all=H>0,full=full,late=yr>=2021,thin=H<60,mid=(H>=60)&(H<120)).items():
    t2(n,H,k)
    for b in(-.217,-.3,-.434):
        t2(f'  raise {b}',u(H,b),k)
