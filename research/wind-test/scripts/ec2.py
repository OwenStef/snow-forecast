from sb2 import *
from ecmp import d,L
print('\n=== E2'); CR=['stowe','sundayriver']
d=d[~(d.lift.isin(CR)&d.lo.isna())].reset_index(drop=True); d['e']=cold(d).where(d.lift.isin(CR),0.).fillna(0.); print(d.groupby('lift').y.agg(['size','sum']).T.to_string())
def fj(q,use,tau=1.5):
    I=q.lift.map({l:i for i,l in enumerate(L)}).values; x=q.x.values; y=q.y.values; n=len(L); C=np.stack([np.where(q.lift==r,q.e,0) for r in use],1) if use else np.zeros((len(q),0)); c=C.shape[1]
    def f(t):
        T=sg(t[1]); m=t[2+c:]; a=x-m[I]*10; s=sg(t[0]*a+C@t[2:2+c]); p=np.clip(T*s,1e-5,1-1e-5); g=-(y/p-(1-y)/(1-p)); v=g*T*s*(1-s); mm=m-m.mean()
        return -(y*np.log(p)+(1-y)*np.log(1-p)).sum()+(mm**2).sum()/2/tau**2+(t[1]-1.2)**2+(t[2:2+c]**2).sum()/8,np.r_[(v*a).sum(),(g*s*T*(1-T)).sum()+(t[1]-1.2)*2,C.T@v+t[2:2+c]/4,np.bincount(I,-v*t[0]*10,n)+mm/tau**2]
    t=minimize(f,np.r_[.2,1.2,np.zeros(c),np.full(n,3.)],jac=True,method='L-BFGS-B',bounds=[(.03,1),(-1,4)]+[(-4,6)]*c+[(0,9)]*n).x; return t[0],sg(t[1]),dict(zip(use,t[2:2+c])),dict(zip(L,t[2+c:]*10))
pj=lambda m,q:m[1]*sg(m[0]*(q.x-q.lift.map(m[3]))+q.lift.map(m[2]).fillna(0)*q.e).values
if __name__=='__main__':
    def run(sd):
        F=fo(d.wk.values,sd); a,b=np.zeros(len(d)),np.zeros(len(d))
        for z in np.unique(F): i=F!=z; a[~i]=pj(fj(d[i],CR),d[~i]); b[~i]=pj(fj(d[i],[]),d[~i])
        O=[]
        for r in CR: i=(d.lift==r).values; y=d.y.values[i]; O.append(f'{sd} {r} cold {((a[i]-y)**2).mean():.4f} live {((b[i]-y)**2).mean():.4f} better {boot((b[i]-y)**2-(a[i]-y)**2,d.wk.values[i]):.3f} said {a[i].sum():.1f} v {b[i].sum():.1f} of {y.sum()}')
        return '\n'.join(O)
    for o in Parallel(4)(delayed(run)(s) for s in range(4)): print(o)
    t=d[d.day<'2026-10']; m=fj(t,CR); m0=fj(t,[])
    for r in CR:
        z=d[(d.lift==r)&(d.day>'2026-10')]; u=t[t.lift==r].y.mean(); print(r,'Dec cold',round(((pj(m,z)-z.y)**2).mean(),4),'live',round(((pj(m0,z)-z.y)**2).mean(),4),'usual',round(((u-z.y)**2).mean(),4),'said',round(pj(m,z).sum(),1),'/',z.y.sum())
        for l in range(1,6): q=z.drop(columns=['x','lo','e']).merge(XR[(XR.resort==r)&(XR.lead==l)][['day','x']],on='day').merge(R[(R.resort==r)&(R.lead==l)][['day','lo']],on='day').dropna(subset=['x']); q['e']=cold(q); print('  lead',l,len(q),'cold',round(((pj(m,q)-q.y)**2).mean(),4),'live',round(((pj(m0,q)-q.y)**2).mean(),4),'usual',round(((u-q.y)**2).mean(),4))
    m=fj(d,CR); print('FINAL',m)
