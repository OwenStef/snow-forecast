from joint import *
Rk=R[k][:,:,2]; Rw=R[k][:,:,0]/25.4
from sklearn.linear_model import QuantileRegressor
d['lo'],d['hi'],d['sd']=np.nanmin(Rk,1),np.nanmax(Rk,1),np.nanstd(Rk,1)
X=lambda t:np.c_[t.I,t.sd,np.sqrt(t.I.clip(0))]
def pin(y,q,t): return np.where(y>=q,t*(y-q),(1-t)*(q-y))
def sh(l,t,lo,hi,bl=None,bh=None):
    y=t.y.values; s=f'{l:22s}'
    for a,b in((1,3),(3,6),(6,10),(10,99)):
        z=((t.I>=a)&(t.I<b)).values
        if z.sum()>25: s+=f' | {a}-{b} n{z.sum()}: under {100*(y[z]<lo[z]-.05).mean():.0f} in {100*((y[z]>=lo[z]-.05)&(y[z]<=hi[z]+.05)).mean():.0f} over {100*(y[z]>hi[z]+.05).mean():.0f} w {np.mean(hi[z]-lo[z]):.1f}'
    z=(t.I>=1).values; p=(pin(y,lo,.1)+pin(y,hi,.9))[z].mean(); s+=f' || pinball {p:.3f}'; print(s); return p
a,b=d[d.win==0],d[d.win==1]
def fitq(t):
    t=t[t.I>=.3]; t=t.sample(min(len(t),6000),random_state=0); return [QuantileRegressor(quantile=q,alpha=0,solver='highs').fit(X(t),t.y) for q in(.1,.9)]
if __name__=='__main__':
    sh('today, 24-25',a,a.lo.values,a.hi.values)
    lo,hi=np.zeros(len(a)),np.zeros(len(a))
    for q in range(5):
        z=(a.fold==q).values; m=fitq(a[~z]); lo[z],hi[z]=[np.clip(v.predict(X(a[z])),0,None) for v in m]
    sh('quantile, held out',a,lo,hi); m=fitq(a); print([(v.intercept_.round(2),v.coef_.round(2)) for v in m]); z=(a.z>-.2).values; sh(' above 6500 today',a[z],a.lo.values[z],a.hi.values[z]); sh(' above 6500 new',a[z],lo[z],hi[z])
    lo2,hi2=[np.clip(v.predict(X(b)),0,None) for v in m]; print('CHECK 25-26'); sh('today',b,b.lo.values,b.hi.values); sh('new',b,lo2,hi2); z=(b.z>-.2).values; sh(' above 6500 today',b[z],b.lo.values[z],b.hi.values[z]); sh(' above 6500 new',b[z],lo2[z],hi2[z])
