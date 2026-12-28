from cap import *
def fair(t,y,x,i,day,f):
    k=np.isfinite(f[i]); y,x,i,day=y[k],x[k],i[k],day[k]; c=x*f[i]; T=12.7; ets=[]
    def b(e,e0):
        u,ii=np.unique(day,return_inverse=True); A=np.bincount(ii,e-e0); C=np.bincount(ii,e0); r=np.random.default_rng(0).integers(0,len(u),(2000,len(u))); q=100*A[r].sum(1)/C[r].sum(1); return f'{100*A.sum()/C.sum():+.1f}% ({np.quantile(q,.025):+.1f} to {np.quantile(q,.975):+.1f})'
    for v in(x,c): h=((v>=T)&(y>=T)).sum(); fa=((v>=T)&(y<T)).sum(); m=((v<T)&(y>=T)).sum(); r=(h+fa)*(h+m)/len(y); ets.append((round((h-r)/(h+fa+m-r),3),int(h),int(fa),int(h+m)))
    S=(y>=T)|(x>=T)|(c>=T); e,e0=abs(c-y),abs(x-y); print(f'{t:36s} all miss {b(e,e0)} | squared miss {b((c-y)**2,(x-y)**2)} | storm by either forecast or measured {b(e*S,e0*S)} | 0.5 in skill, right, wrong, of {ets[0]} -> {ets[1]}')
print('FAIR')
for nm,f in(('own',F),('within 5 km',T)):
    for t in sets: fair(nm+', '+t[0],*t[1:],f)
