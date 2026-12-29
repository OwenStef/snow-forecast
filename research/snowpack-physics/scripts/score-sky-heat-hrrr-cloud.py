import numpy as np
A=np.load('sr.npy');s,mo,h,L,t,rh,HL,cc,Ht=A.T[:9];c=np.clip(cc/100,0,1);T=t+273.15;SB=5.67e-8*T**4
es=lambda t:6.1078*np.exp(17.08*t/(234.2+t));e=np.clip(rh,1,100)/100*es(t)
def f(a=.23,b=.484,o=.976,p=2,T=T,e=e,c=c):return ((a+b*(e*100/T)**.125)*(1-c**p)+o*c**p)*5.67e-8*T**4
F=f()
def st(x,q):d=(x-L)[q];return '%.1f/%.1f'%(d.mean(),np.sqrt((d*d).mean()))
print('bias/rmse W/m2: our formula (measured T,RH; HRRR cloud), HRRR')
for n,q in [('all',L>0),('Table Mtn',s==0),('Fort Peck',s==1),('Desert Rock',s==2),('below 5C',t<5),('Dec-Feb',(mo>11)|(mo<3)),('Mar-May',(mo>2)&(mo<6)),('night',(h>2)&(h<13)),('cloud<5%',cc<5),('5-95',(cc>=5)&(cc<95)),('>95',cc>=95)]:
    print(n,q.sum(),st(F,q),st(HL,q),'obs emis %.3f'%np.mean((L/SB)[q]))
# fit coefficients: clear offset a, overcast o, exponent p; leave one station out
import itertools
def fit(q):
    return min(((np.mean((f(a,b,o,p)-L)[q]**2),a,b,o,p) for a in np.arange(.13,.27,.01) for b in(.44,.484,.52) for o in np.arange(.82,1.0,.02) for p in(.5,1,2,3)))
for k in range(3):
    q=s!=k;m=fit(q);G=f(*m[1:]);print('fit without',k,np.round(m[1:],3),'held-out',st(G,s==k),'ours',st(F,s==k),'HRRR',st(HL,s==k))
m=fit(L>0);print('all',np.round(m,3))
q=t<5;m=fit(q);print('cold only',np.round(m,3),st(f(*m[1:]),q))
