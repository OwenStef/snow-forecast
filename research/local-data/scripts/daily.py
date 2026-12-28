import sys; sys.argv=['x','2020']
from ev import *
# each SNOTEL hidden in turn: daily water and temperature from ONE other station at a given distance and height gap, and from the weather model
D=np.hypot((la[:,None]-la)*111.2,(lo[:,None]-lo)*111.2*np.cos(np.radians(la))[:,None]); H=abs(el[:,None]-el); np.fill_diagonal(D,1e9)
win=slice(31,151) # Nov to Feb
for L in(-1,0,1): print('temperature day offset',L,round(float(np.nanmedian([np.corrcoef(*(lambda a,b:(a[~np.isnan(a)],b[~np.isnan(a)]))(np.diff(STt[i,32:150]),np.diff(SMT[i,32+L:150+L])))[0,1] for i in range(0,len(ST),4)])),2))
w=SP[:,win];t=STt[:,win];mw=SM[:,win];mt=SMT[:,win]; w3=np.nan_to_num(w).reshape(len(w),-1,3).sum(2); m3=mw.reshape(len(w),-1,3).sum(2)
def rep(i,j,nm):
    g=np.exp(.04*(el[i]-el[j])/100)[:,None]; tj=t[j]-6.5*(el[i]-el[j])[:,None]/1000
    s=np.nansum(w[i],1); f=np.nansum(w[j],1)*g[:,0]; c=[np.corrcoef(a,b)[0,1] for a,b in zip(w3[i],w3[j]*g)]
    e=abs(tj-t[i]); print(f"{nm:34s} pairs {len(i):5d}  winter water miss {100*np.median(abs(f-s)/s):3.0f}%  3-day water match r {np.nanmedian(c):.2f}  miss per wet 3 days {np.mean(abs(w3[i]-w3[j]*g)[w3[i]>5]):4.1f} mm  daily temp miss {np.nanmean(e):.1f} C  after removing its usual offset {np.nanmean(abs(tj-t[i]-np.nanmean(tj-t[i],1,keepdims=True))):.1f} C")
s=np.nansum(w,1);f=mw.sum(1);c=[np.corrcoef(a,b)[0,1] for a,b in zip(w3,m3)]
print(f"weather model: winter water miss {100*np.median(abs(f-s)/s):.0f}%  lean {100*np.median((f-s)/s):+.0f}%  r {np.nanmedian(c):.2f}  wet 3 days {np.mean(abs(w3-m3)[w3>5]):.1f} mm  temp miss {np.nanmean(abs(mt-t)):.1f} C  lean {np.nanmean(mt-t):+.1f}  after offset {np.nanmean(abs(mt-t-np.nanmean(mt-t,1,keepdims=True))):.1f} C")
rng=np.random.default_rng(1)
for a,b in((0,10),(10,25),(25,50),(50,100),(100,150),(150,200),(200,300)):
    for h0,h1 in((0,150),(150,400),(400,1200)):
        i,j=np.where((D>=a)&(D<b)&(H>=h0)&(H<h1))
        if len(i)>3000: q=rng.choice(len(i),3000,False);i,j=i[q],j[q]
        if len(i)>20: rep(i,j,f'{a}-{b} km, {h0}-{h1} m apart')
