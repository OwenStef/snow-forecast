# after the verdict, only to explain question 5: does the runs' disagreement matter, or only the wider curve? Same fit without the spread term
import q35; from q35 import *
T=json.load(open(F))
for j,L in ((0,2),(1,5)):
    xs=[load(TUNE,j,n) for n in KIND]
    for x in xs: x['base']=crpsE(center(x),x['y']).mean()
    f=lambda t:sum(crps(t[0]*x['one']+t[1]*x['a'],np.full(len(x['y']),abs(t[2])*x['one']),x['y']).mean()/x['base'] for x in xs); g=lambda t:sum(crps(t[0]*x['one']+t[1]*x['a'],abs(t[2])*x['one']+abs(t[3])*np.maximum(x['a'],0),x['y']).mean()/x['base'] for x in xs)
    a=minimize(f,[-.1,1,1],method='Nelder-Mead').x; b=minimize(g,[-.1,1,.2,.5],method='Nelder-Mead',options=dict(maxiter=600)).x; e=T['emos'][str(L)]
    for w in CHECK:
        for n in KIND:
            x=load(w,j,n); base=sum(brier(x,oddsnow(x))); q=lambda m,s:round((sum(brier(x,np.stack([1-ndtr((k-m)/s) for k in x['amt']],1)))/base-1)*100,1); m,s=params(x,e['t'],e['which'])
            print('day',L,NAME[w],n,'against today: one width',q(a[0]*x['one']+a[1]*x['a'],np.full(len(x['y']),abs(a[2])*x['one'])),'% | width from the average',q(b[0]*x['one']+b[1]*x['a'],np.maximum(abs(b[2])*x['one']+abs(b[3])*np.maximum(x['a'],0),1e-3)),'% | width from the disagreement (E1)',q(m,s),'%')
