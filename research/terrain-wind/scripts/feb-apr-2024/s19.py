import sys,os,pickle; ck='check' in sys.argv; sys.argv=['x']; W0=sys.path[:]
import numpy as np,pandas as pd
def load(D): # one directory's station days with every model's inches and NBM's own
    os.chdir(D); import subprocess
    code="""
import sys; sys.argv=['x']; sys.path.insert(0,'.')
exec(open('slr.py').read().split("a,b=d[d.win==0]")[0])
import joint; RR=joint.R[joint.k][np.asarray(ok)]; assert len(RR)==len(d); assert np.nanmax(abs(joint.mix(RR,W1)[:,2]-d.I.values))<1e-3
z=np.load('fc/nbs.npz'); f=np.isfinite(z['s']); c=np.concatenate([np.zeros((len(f),1)),np.cumsum(np.where(f,z['s'],0),1,dtype='f8')],1); n=np.concatenate([np.zeros((len(f),1)),np.cumsum(f,1)],1); j=np.searchsorted(z['t'],d.u.values+3600); e=np.minimum(j+24,c.shape[1]-1); i=d.i.values; v=np.where(n[i,e]-n[i,j]==24,(c[i,e]-c[i,j])/2.54,np.nan)
np.savez('out/s19.npz',X=RR[:,:,2],w=RR[:,3,0]/25.4,N=v,I=d.I,y=d.y,u=d.u,win=d.win,i=i)
"""
    subprocess.run([sys.executable,'-W','ignore','-c',code],check=True); return dict(np.load('out/s19.npz'))
J='/home/user/jt'; sys.path.insert(0,J)
if not os.path.exists(J+'/out/s19.npz'): load(J)
if not os.path.exists('/home/user/jw/out/s19.npz'): load('/home/user/jw')
os.chdir(J); from lib import W1,W2,mix; from cons import rep as rp; from build import MODELS
b=dict(np.load('out/s19.npz')); n=dict(np.load('/home/user/jw/out/s19.npz')); cut=lambda z,k:{a:v[k] for a,v in z.items()}
def cand(z,nm,W=W1,sc=1.):
    ok=np.isfinite(z['N']); s=z['X'][:,3]
    if nm=='N1': X=z['X'].copy(); X[:,3]=np.where(ok,z['N'],s); return mix(X,W)
    k=float(nm[2:]); w=np.maximum(z['w'],1e-6); q=np.clip(z['N']/w,4,30)/np.clip(s/w,4,30); return sc*z['I']*np.where(ok&(z['w']>=.05)&(s>0),q**k,1)
A=cut(b,b['win']==0); S={}
print('NBM inches finite',np.isfinite(b['N']).mean(),'own/site total',np.nansum(A['N'])/np.nansum(A['X'][:,3]),'NBM own bias',np.nansum(A['N'])/A['y'].sum())
for nm in('N1','N2.5','N21'):
    c=cand(A,nm); S[nm]=1. if nm=='N1' else A['I'].sum()/c.sum(); rp(f'{nm} x{S[nm]:.2f} 24-25',A['y'],A['I'],cand(A,nm,sc=S[nm]),A['u']//86400)
if not ck: sys.exit()
nm,sc='N2.5',S['N2.5']; pool=[]
def go(l,z,W=W1): c=cand(z,nm,W,sc); g=np.isfinite(c)&np.isfinite(z['I']); rp(l,z['y'][g],z['I'][g],c[g],z['u'][g]//86400); return z['y'][g],z['I'][g],c[g],z['u'][g]//86400
print('CHECK'); pool+=[go('25-26',cut(b,b['win']==1)),go('Feb-Apr 2024',n)]
AA=np.stack([np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS],2); f=pd.read_parquet('out/rf.parquet'); f=f[(f.n==1)&f.L.isin([1,2])].reset_index(drop=True); d0=int(pd.Timestamp('2026-09-25').timestamp()); r=((f.u-d0)//86400-(f.L-1)).values; h=((f.u-d0)%86400//3600+24*(f.L-1)).values; i=f.i.values
from build import hourly; P=pickle.load(open('fc/nbsf.pkl','rb')); days=[f'{d:%Y%m%d}' for d in pd.date_range('2026-09-25','2026-12-26')]; N=np.full(len(f),np.nan)
import build
for q,dd in enumerate(days):
    g=np.where(r==q)[0]
    if len(g): 
        hr,x=P[dd]; H,_=hourly(hr,x,hr,np.zeros_like(x),84); c=np.concatenate([np.zeros((len(H),1)),np.cumsum(H,1)],1); N[g]=(c[i[g],h[g]+24]-c[i[g],h[g]])/2.54
D=lambda n_:AA[r,n_,:,i,h+24]-AA[r,n_,:,i,h]
z=dict(X=D(2),w=D(0)[:,3]/25.4,N=N,I=f.I.values,y=f.y.values,u=f.u.values); print('fall finite',np.isfinite(N).mean(),'max mismatch',np.nanmax(abs(mix(z['X'][f.L==1],W1)-z['I'][f.L==1])))
o=[go(f'fall day {L}',cut(z,(f.L==L).values),W1 if L==1 else W2) for L in(1,2)]; fall=[np.concatenate(a) for a in zip(*o)]; rp('fall both',*fall); pool.append(fall)
rp('ALL THREE',*[np.concatenate(a) for a in zip(*pool)])
