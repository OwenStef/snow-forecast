import os,sys; os.chdir('/home/user/bt'); sys.path.insert(0,'.'); from t9 import *
D=pd.read_parquet('out/tf7.parquet'); W={'h':np.array([1,.5,.5,3.6,.5,1.7,.5,.5,.6,.5,1.]),'l':np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5])}
for L in range(1,8):
    d=D[D.L==L]; H,yh=XY(d,'h'); Lo,yl=XY(d,'l'); k=(np.isfinite(H).sum(1)>=6)&(np.isfinite(Lo).sum(1)>=6)&(abs(np.nanmean(H,1)-yh)<30); h,l=av(H[k],W['h']),av(Lo[k],W['l']); r=h-l; yh,yl=yh[k],yl[k]; dd=np.unique(d.date.values[k],return_inverse=True)[1]
    for n,y,a,b in(('high',yh,h+1.6,h-.13+.11*r),('low',yl,l,l+1.84-.12*r)):
        e,e0=np.bincount(dd,abs(b-y)),np.bincount(dd,abs(a-y)); R=np.random.default_rng(0).integers(0,len(e),(1000,len(e))); z=100*(e[R].sum(1)/e0[R].sum(1)-1); print(n,'day',L,len(y),f'{100*(e.sum()/e0.sum()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) 8F+ {100*(abs(a-y)>8).mean():.2f}->{100*(abs(b-y)>8).mean():.2f}')
