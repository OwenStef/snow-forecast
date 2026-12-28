import sys,io,contextlib,pickle,os; os.chdir('/home/user/bt'); sys.path.insert(0,'.'); import eccodes
with contextlib.redirect_stdout(io.StringIO()): exec(open('lag.py').read().split('for g,Ls in G.items()')[0])
G_,E_=pickle.load(open('/home/user/ens/ens.pkl','rb')); g={(d,h):v for _,d,h,v in G_ if v is not None}; e={(d,h):v[0] for _,d,h,v in E_ if v is not None}; NA=len(p); ds=[f'{d:%Y%m%d}' for d in days]
def ens(L,cell,h0,run): # GEFS and ECMWF averages in mm for 24 h that start h0 hours after midnight UTC
    gm=np.full(len(cell),np.nan); em=gm.copy(); s=24*(L-1)
    for r in np.unique(run):
        k=np.where(run==r)[0]
        if not 0<=r<len(ds): continue
        d=ds[r]
        try:
            B=np.stack([g[d,s+x] for x in(12,18,24,30,36)]); f=((h0[k]-6)/6).clip(0,1) # hours 6 to 12 partly, 30 to 36 partly
            gm[k]=B[0,cell[k]]*(1-f)+B[1:4,cell[k]].sum(0)+B[4,cell[k]]*f
        except KeyError: pass
        if (d,s+6) in e and (d,s+30) in e: em[k]=(e[d,s+30]-e[d,s+6])[cell[k]]
    return gm,em
def models(L): 
    r=hh0//24-(L-1); h=hh0%24+24*(L-1); X=np.full((len(o),11),np.nan); ok=(r>=0)&(r<len(days))&(h+24<=195); X[ok]=A[r[ok],:,I[ok],h[ok]+24]-A[r[ok],:,I[ok],h[ok]]; return X,r,hh0%24
def comb(X,Z,k,L):
    if k=='only': return np.nanmean(Z,1)
    w=W2 if L<=4 else EQ; return mix(np.c_[X,Z],np.r_[w,k,k])
if __name__=='__main__':
    R={}
    for L in(4,5,6,7):
        X,r,h0=models(L); Z=np.stack(ens(L,I,h0,r),1); q=np.isfinite(F[L])&np.isfinite(Z).all(1); a,b=q&(D0<cut),q&(D0>=cut); best=(0,0)
        print('means mm: measured',y0[a].mean().round(2),'today',F[L][a].mean().round(2),'GEFS, ECMWF',Z[a].mean(0).round(2))
        for k in(1,2,4,8,'only'):
            c=comb(X[a],Z[a],k,L); s,t=sc(f'day {L} k{k}',y0[a],F[L][a],c,D0[a]); T=12.7; et=lambda v:(lambda H,f,m,n:(H-(H+f)*(H+m)/n)/(H+f+m-(H+f)*(H+m)/n))(((v>=T)&(y0[a]>=T)).sum(),((v>=T)&(y0[a]<T)).sum(),((v<T)&(y0[a]>=T)).sum(),a.sum())
            if t<=0 and et(c)>=et(F[L][a]) and s<best[0]: best=(s,k)
        print('  picked',best[1]); R[L]=best[1]
        if best[1]: sc(f'CHECK day {L} k{best[1]}',y0[b],F[L][b],comb(X[b],Z[b],best[1],L),D0[b])
