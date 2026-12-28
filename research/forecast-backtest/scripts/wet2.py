from wet import *
(o,out),=load('fit'); wt,w=wts(o); y=o.snow.values; day=o.start.dt.floor('D').values; al=np.arange(len(o)); b=fore(out,wt,al,None,None)
print('any strength at all, tuning data')
for nm,g in (('West',w),('West above 6,500 ft',w&(elev[o.i.values]>1981)),('rest of US',~w)):
    s=np.where(g&np.isfinite(b)&((b>.05)|(y>0)))[0]
    for c in (.05,.1,.2,.4): f=fore(out,wt,s,'all',[c]); t=stats(f,b[s],y[s],day[s]); print(nm,c,{k:tuple(map(float,v)) if isinstance(v,tuple) else float(v) for k,v in t.items() if k in('pct','miss6','tot6any','tot6meas','n6')})
print("today's totals, forecast against measured new snow (no correction)")
def show(tag,o,out,L=0):
    wt,w=wts(o,L); y=o.snow.values; b=fore(out,wt,np.arange(len(o)),None,None); wo=o.water.values/25.4
    for nm,g in (('West',w),('West above 6,500 ft',w&(elev[o.i.values]>1981)),('rest of US',~w)):
        g=g&np.isfinite(b); r=lambda m:f'{(b[m].sum()/y[m].sum()-1)*100:+.0f}% (n {m.sum()})' if m.sum()>14 else '-'; m=g&np.isfinite(wo)&(wo>=1)&(y>=3); print(tag,nm,'| measured 6+:',r(g&(y>=6)),'| forecast 6+:',r(g&(b>=6)),'| either:',r(g&((y>=6)|(b>=6))),'| wet storms, 1 in water and 3 in snow measured:',r(m),'inches per inch of water',round(y[m].sum()/max(wo[m].sum(),.1),1))
show('24-25',o,out); (o2,u2),=load('w2'); show('25-26',o2,u2)
R=load('c2')
for L,(q,u) in enumerate(R): show(f'as issued day {L+1}',q,u,L)
