# afterwards, not part of the rule: the two runners-up on the same checks, and how sure the change in 45 mph skill is
from gw import *
def skill(d,v,k):
    y=d.obs.values>=k; p=av(d,v)>=k; u,ii=np.unique(d.day,return_inverse=True); return np.c_[np.bincount(ii,p&y),np.bincount(ii,p&~y),np.bincount(ii,~p&y),np.bincount(ii)]
def ets(t): h,f_,m,n=t.T; r=(h+f_)*(h+m)/n; return (h-r)/(h+f_+m-r)
for n in('NBM x10','snow weights','fitted'):
    print('\n'+n)
    for lab,d in(('late fall day 1',late),('last winter',w),('late fall day 2',f2),('late fall day 3',f3)):
        for l2,z in(('all',d),('near ski areas',d[d.id.isin(ski)]),('exposed',d[d.id.isin(ex)])):
            A,B=skill(z,E,45),skill(z,G[n],45); r=np.random.default_rng(0).integers(0,len(A),(2000,len(A))); q=ets(B[r].sum(1))-ets(A[r].sum(1)); x,c,y=av(z,E),av(z,G[n]),z.obs.values; st=(x>=45)|(c>=45)|(y>=45)
            print(f'{lab:16s} {l2:15s} miss {100*(abs(c-y).mean()/abs(x-y).mean()-1):+.1f}% | 45 mph skill {ets(A.sum(0)[None])[0]:.3f} -> {ets(B.sum(0)[None])[0]:.3f} (change {np.quantile(q,.025):+.3f} to {np.quantile(q,.975):+.3f}) | miss on strong days {100*(abs(c-y)[st].mean()/abs(x-y)[st].mean()-1):+.1f}%')
