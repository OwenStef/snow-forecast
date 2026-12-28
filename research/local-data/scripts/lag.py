import sys; sys.argv=['x','2020']
from tune import *
c={-1:[],0:[],1:[]}; ct={-1:[],0:[],1:[]}
for p in US:
    T,R,km,pr=prep(p); j=km.argmin()
    if km[j]>8: continue
    a=np.nan_to_num(SP[j])
    for L in c: # station day i against PRISM entry i+L
        c[L].append(np.corrcoef(a[5:-5],pr[0][5+L:ND-5+L])[0,1]); q=~np.isnan(STt[j][5:-5]); ct[L].append(np.corrcoef(np.diff(STt[j])[5:-5][:140][~np.isnan(np.diff(STt[j])[5:-5][:140])],np.diff(pr[1])[5+L:145+L][~np.isnan(np.diff(STt[j])[5:-5][:140])])[0,1])
print('PRISM offset',{k:(round(np.median(v),2),round(np.nanmedian(ct[k]),2)) for k,v in c.items()},len(c[0]))
# how much noise the daily max(0, fall, water) adds
r=[];r2=[]
for i,n in enumerate(ST):
    F=[None]*(ND+1)
    for e in raw[n['id']]['data']:
        if e['stationElement']['elementCode']=='PREC':
            for v in e['values']:
                k=di.get(v['date'][:10]); 
                if k is not None: F[k]=v['value']
    F=np.array([np.nan if x is None else x for x in F],float); d=np.diff(F); tot=np.nanmax(F)-F[0]; r.append(SP[i].sum()/25.4/tot if tot>2 else np.nan); r2.append(np.nansum(np.maximum(0,d))/tot if tot>2 else np.nan)
print('season sum of daily rises over the running total: with snow water',np.nanpercentile(r,[10,50,90]).round(2),' precipitation only',np.nanpercentile(r2,[10,50,90]).round(2))
