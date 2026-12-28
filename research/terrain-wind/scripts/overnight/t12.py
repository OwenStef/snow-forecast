from t9 import *
WL=np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5]); N=len(p); x,y_=p.lon.values*52,p.lat.values*69; D=np.hypot(x[:,None]-x,y_[:,None]-y_); D=np.hypot(D,(EL[:,None]-EL)/100) # 100 m of height counts as a mile
D0=np.hypot(x[:,None]-x,y_[:,None]-y_); D[(D0<1)|(D0>30)]=np.inf; snt=np.isin(np.arange(N),A.i.unique()); D[:,~snt]=np.inf; NB=np.argsort(D,1)[:,:8]; OKN=np.take_along_axis(D,NB,1)<np.inf
def grid(d,q,b):
    dd=pd.to_datetime(d.date.values); d0=dd.min(); T=(dd.max()-d0).days+1; k=((dd-d0).days).values; F=np.full((N,T),np.nan); Y=F.copy(); F[d.i.values,k]=b; Y[d.i.values,k]=XY(d,q)[1]; return F,Y,d.i.values,k
def corr(E,n,K,lag): # mean miss of the n days ending lag days before, over K neighbours
    f=np.isfinite(E); c=np.cumsum(np.c_[np.zeros(N),np.where(f,E,0)],1); m=np.cumsum(np.c_[np.zeros(N),f],1); T=E.shape[1]; a=np.arange(T); hi=np.clip(a-lag+1,0,T); lo=np.clip(hi-n,0,T); S,M=c[:,hi]-c[:,lo],m[:,hi]-m[:,lo]; g=(M>=max(2,n//2)); mm=np.where(g,S/np.maximum(M,1),0); o=OKN[:,:K]; s=(mm[NB[:,:K]]*(g[NB[:,:K]]&o[:,:,None])).sum(1); w=(g[NB[:,:K]]&o[:,:,None]).sum(1); return np.where(w>0,s/np.maximum(w,1),0)
base=lambda d,q:av(XY(d,q)[0],WL if q=='l' else np.ones(11))
def rep2(l,y,b,c,day):
    u,ii=np.unique(day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); e,e0=abs(c-y),abs(b-y); z=100*(np.bincount(ii,e)[r].sum(1)/np.bincount(ii,e0)[r].sum(1)-1); print(f'{l:18s} {e0.mean():.2f}->{e.mean():.2f} {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) over 8F {100*(e0>8).mean():.1f}->{100*(e>8).mean():.1f}%')
for q in 'lh':
    F,Y,i,k=grid(S['24-25'],q,base(S['24-25'],q)); E=F-Y; g=np.isfinite(E); best=[]
    for n in(3,7,14,30):
        for K in(1,3,8):
            C=corr(E,n,K,1)
            for s in(.25,.5,.75,1): best.append((abs(E-s*C)[g].mean(),n,K,s))
    best.sort(); print(q,'today',round(abs(E[g]).mean(),3),[(round(a,3),)+b for a,*b in best[:4]] if 0 else best[:4]); _,n,K,s=best[0]
    for name in list(S)[1:]:
        d=S[name]; L=int(name[-1]) if 'fall' in name else 1; F,Y,i,k=grid(d,q,base(d,q)); 
        if L>1: F1,Y1,_,_=grid(S['fall day 1'],q,base(S['fall day 1'],q)); d0=min(pd.to_datetime(S['fall day 1'].date)),min(pd.to_datetime(d.date)); off=(d0[1]-d0[0]).days; E1=(F1-Y1)[:,off:off+F.shape[1]]; E1=np.c_[E1,np.full((N,F.shape[1]-E1.shape[1]),np.nan)]
        else: E1=F-Y
        C=corr(E1,n,K,L); rep2(q+' '+name,Y[i,k],F[i,k],(F-s*C)[i,k],k)
