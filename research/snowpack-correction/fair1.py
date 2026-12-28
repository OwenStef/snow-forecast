# The headline numbers again, with storm days picked the same way for both forecasts: measured or either forecast at the mark.
from dens1 import *
import sys
def fair(y,f0,f1,w,big):
    u=np.unique(w);rng=np.random.default_rng(0);ii=rng.integers(0,len(u),(2000,len(u)));o=[f'n {len(y)}']
    for nm,q in(('all',y>-1),('storm',(y>=big)|(f0>=big)|(f1>=big)),('measured big',y>=big)):
        a=np.array([[abs(f1-y)[(w==t)&q].sum(),abs(f0-y)[(w==t)&q].sum()] for t in u]);b=a[ii].sum(1);p=np.nanpercentile((b[:,0]/b[:,1]-1)*100,[2.5,97.5]);o.append(f'{nm} (n {q.sum()}) {(a[:,0].sum()/a[:,1].sum()-1)*100:+.1f}% [{p[0]:+.1f},{p[1]:+.1f}]')
    return ' | '.join(o)
T0=tab(W[W.snowtel],'PRCP','F');lw=lean(T0,5,20);lo_=lean(T0,5,5,True);fl=factor(s,10,200,SNO)[0]
for l in(1,2,3,4):
    FP,FI=blendF(l,'P'),blendF(l,'I');a=awdb&np.isfinite(PR)&np.isfinite(FP);b=~awdb&np.isfinite(SN)&np.isfinite(FI);print('== day',l)
    print(' area lean from nearby stations, SNOTEL water ',fair(PR[a],FP[a],(FP*lw[k])[a],wk[a],1))
    print(" area lean from the station's own winters      ",fair(PR[a],FP[a],(FP*lo_[k])[a],wk[a],1))
    for nm,x in(('area lean',lw),('fluffiness',fl),('both',lw*fl)):print(f' {nm:11s}, inches at gauges ',fair(SN[b],FI[b],(FI*x[k])[b],wk[b],6))
