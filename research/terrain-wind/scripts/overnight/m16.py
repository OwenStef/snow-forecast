import sys,os; os.chdir('/home/user/tp'); import numpy as np,pandas as pd; from scipy.optimize import minimize
sys.path.insert(0,'/home/user/bt'); from build import MODELS
def av(X,w): f=np.isfinite(X); return (np.where(f,X,0)*w).sum(1)/(f*w).sum(1)
W={'h':np.array([1,.5,.5,3.6,.5,1.7,.5,.5,.6,.5,1.]),'l':np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5])}
A=pd.read_parquet('out/tw.parquet'); F=pd.read_parquet('out/tf.parquet'); C=pd.read_parquet('/home/user/bt/out/tw.parquet'); G=pd.read_parquet('/home/user/bt/out/tf.parquet')
if len(sys.argv)>1: print(A.columns.tolist(),C.columns.tolist(),G.columns.tolist(),len(A),len(C)); print(C.head(2).T); sys.exit()
def prep(d):
    H,L=[d[[q+'_'+m for m in MODELS]].values.astype(float) for q in'hl']; y=d['TMAX' if 'TMAX' in d else YC].values.astype(float); ok=(np.isfinite(H).sum(1)>=6)&(np.isfinite(L).sum(1)>=6)&np.isfinite(y); day=pd.to_datetime(d.date).values.astype('datetime64[D]'); h,l=av(H[ok],W['h']),av(L[ok],W['l']); g=abs(h-y[ok])<30
    return dict(h=h[g],r=(h-l)[g],y=y[ok][g],day=day[ok][g],m=pd.DatetimeIndex(day[ok][g]).month.values)
YC=[c for c in C.columns if c.lower() in('tmax','hi','high','yh','y_h','h')][:1]; YC=YC[0] if YC else None
s=lambda d:d.date.astype(str)<'2025-07-01'
S={'S 24':prep(C[s(C)]),'O 24':prep(A[s(A)]),'S 25':prep(C[~s(C)]),'O 25':prep(A[~s(A)]),'S fall':prep(G[G.L.isin([1,2,3])]),'O fall':prep(F[F.L.isin([1,2,3])])}
def rep(l,d,add):
    e,e0=abs(d['h']+add-d['y']),abs(d['h']+1.6-d['y']); u,ii=np.unique(d['day'],return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); z=100*(np.bincount(ii,e)[r].sum(1)/np.bincount(ii,e0)[r].sum(1)-1); print(f'{l:14s} n{len(e)} {e0.mean():.2f}->{e.mean():.2f} {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) 8F+ {100*(e0>8).mean():.1f}->{100*(e>8).mean():.1f}%')
a,b=S['S 24'],S['O 24']; M=np.full(13,1.6)
for m in range(1,13):
    g=[d['y'][d['m']==m]-d['h'][d['m']==m] for d in(a,b)]; g=[x for x in g if len(x)>300]
    if g: M[m]=.8+.5*np.mean([np.median(x) for x in g])
f=lambda v:np.mean([abs(d['h']+v[0]+v[1]*d['r']-d['y']).mean() for d in(a,b)]); v=minimize(f,[1.6,0.],method='Nelder-Mead').x; print('months',M.round(1)[[10,11,12,1,2,3,4]],'range',v.round(2))
for k,d in S.items(): rep('M '+k,d,M[d['m']]); rep('R '+k,d,v[0]+v[1]*d['r'])
