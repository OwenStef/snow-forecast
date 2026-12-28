import sys
from lib import *; from build import MODELS
from scipy.optimize import nnls
o=pd.read_parquet('obs/days.parquet'); o=o[(p.src.values[o.i]=='SNTL')&(o.start>='2026-09-27')&(p.g.values[o.i]=='west')&o.water.notna()]
days=pd.date_range('2026-09-25','2026-12-26'); d0=days[0]; A=np.stack([np.load(f'out/A_{m}.npy',mmap_mode='r')[:,0] for m in MODELS],1); T={}
for L in(5,6,7):
    h=((o.start-d0).dt.total_seconds()//3600).astype(int).values; r=h//24-(L-1); hh=h%24+24*(L-1); ok=(r>=0)&(r<len(days))&(hh+24<=195); X=A[r[ok],:,o.i.values[ok],hh[ok]+24]-A[r[ok],:,o.i.values[ok],hh[ok]]; y=o.water.values[ok]; k=np.isfinite(X).sum(1)>=6; T[L]=(X[k],y[k],o.start.values[ok][k].astype('datetime64[D]'))
cut=np.datetime64('2026-11-21'); E=[MODELS.index('ecmwf_ifs025'),MODELS.index('ecmwf_aifs025_single')]
part=lambda late:{L:tuple(a[(T[L][2]>=cut)==late] for a in T[L]) for L in T}
tr=part(False); X=np.concatenate([tr[L][0] for L in T]); y=np.concatenate([tr[L][1] for L in T]); f=np.isfinite(X); live=f.mean(0)>.5; k=f[:,live].all(1); v,_=nnls(np.vstack([X[k][:,live],1e6*np.ones(live.sum())]),np.r_[y[k],1e6]); D2=np.zeros(11); D2[live]=.5*v/v.sum()+.5/live.sum(); D2*=live.sum(); print('fitted',dict(zip([m[:9] for m in MODELS],D2.round(2))))
C={'D1':W2,'D2':np.where(D2>0,D2,1)}; C.update({f'D3 x{k}':np.where(np.isin(range(11),E),k,1.) for k in(2,3,5)}); C.update({f'AIFS x{k}':np.where(np.arange(11)==E[1],k,1.) for k in(3,)})
def rep(l,X,y,day,w):
    a,b=mix(X,EQ),mix(X,w); u,ii=np.unique(day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); e,e0=abs(b-y),abs(a-y); q=lambda s:100*(np.bincount(ii,e*s)[r].sum(1)/np.bincount(ii,e0*s)[r].sum(1)-1); S=((y>=12.7)|(a>=12.7)|(b>=12.7)).astype(float); z,zs=q(np.ones(len(y))),q(S); print(f'{l:18s} n{len(y)} miss {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) sq {100*((e**2).mean()/(e0**2).mean()-1):+.1f}% storm {100*((e*S).sum()/(e0*S).sum()-1):+.1f}% ({np.quantile(zs,.025):+.1f} {np.quantile(zs,.975):+.1f})')
al=lambda P:[np.concatenate([P[L][j] for L in P]) for j in range(3)]
if __name__=='__main__':
    for n,w in C.items(): rep(n+' tuning',*al(tr),w)
    if len(sys.argv)>1:
        te=part(True); w=C[sys.argv[1]]; rep('CHECK all',*al(te),w)
        for L in T: rep(f'  day {L}',*te[L],w)
