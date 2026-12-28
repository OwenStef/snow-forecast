# Same two ideas on whole winters, learned on one and judged on the other: many more big days than one fall. Forecasts here are the models' first hours.
from dens1 import *
import io,contextlib
import fair1
H=W[(W.src=='gauge')&W.SNOW.notna()&W.FI.notna()&(W.SNOW<60)];Z=W[W.snowtel&W.PRCP.notna()&W.F.notna()]
for i,j in((1,2),(2,1)):
    lw=lean(tab(W[W.snowtel&(W.season==i)],'PRCP','F'),5,20);fl=factor(s[s.season==i],10,200,SNO)[0];h=H[H.season==j];z=Z[Z.season==j];print('== learned on winter',i,'judged on winter',j)
    print(' area lean, SNOTEL water    ',fair1.fair(z.PRCP.values,z.F.values,z.F.values*lw[z.k],(z.t0//604800).values,1))
    for nm,x in(('area lean',lw),('fluffiness',fl),('both',lw*fl)):print(f' {nm:11s} inches at gauges',fair1.fair(h.SNOW.values,h.FI.values,h.FI.values*x[h.k],(h.t0//604800).values,6))
