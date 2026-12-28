import numpy as np,datetime as dt
A=np.load('sr.npy');Z=np.load('ec.npz');s,mo,h=A[:,0],A[:,1],A[:,2]
IX=A[:,9].astype(int)
ix=IX;g=lambda v:np.array([Z[f'{v}_{int(k)}'][i] for k,i in zip(s,ix)])
c=np.clip(g('cloud_cover')/100,0,1);te=g('temperature_2m');td=g('dew_point_2m');L,t,rh=A[:,3],A[:,4],A[:,5]
print('ECMWF temp vs measured: mean diff %.2f, r %.3f'%(np.mean(te-t),np.corrcoef(te,t)[0,1]),'cloud r with HRRR %.2f, mean %.2f vs %.2f'%(np.corrcoef(c,A[:,7])[0,1],c.mean(),A[:,7].mean()/100))
es=lambda t:6.1078*np.exp(17.08*t/(234.2+t));T=t+273.15;e=np.clip(rh,1,100)/100*es(t);SB=5.67e-8*T**4
f=lambda a,b,o,p,c=c:((a+b*(e*100/T)**.125)*(1-c**p)+o*c**p)*SB
def st(x,q):d=(x-L)[q];return '%6.1f/%.1f'%(d.mean(),np.sqrt((d*d).mean()))
q0=L>0
for n,x in (('ours',f(.23,.484,.976,2)),('new .88 straight-line',f(.23,.484,.88,1)),('.90',f(.23,.484,.90,1)),('.90 sq',f(.23,.484,.90,2)),('.88 sq',f(.23,.484,.88,2)),('HRRR longwave',A[:,6])):
    print(n.ljust(22),'all',st(x,q0),'| Tbl Ftp Dra',*[st(x,s==k) for k in range(3)],'| clear',st(x,c<.05),'mid',st(x,(c>=.05)&(c<.95)),'overcast',st(x,c>=.95),'| <5C',st(x,t<5))
