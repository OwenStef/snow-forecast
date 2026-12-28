from melt import *
S=lambda a,b:np.mean([sim(x,y) for x,y in zip(a,b)])
G={'snx':[r for r in R if r['s']=='snx'],'snx apr':[r for r in R if r['s']=='snx' and r['m']==4],'pits mar-apr':[r for r in R if r['s']!='snx']}
for f in(.2,.4,.5,.6,.7,.8,.9):
    for nm,W in(('raw M',lambda r:r['g']=='M'),):
        o=[]
        for n,Q in G.items():
            d=np.array([S(np.where(W(r)&(r['k']!='C'),'M',r['k']),r['o'])-S(r['k'],r['o']) if (r['g']=='M').mean()>f else 0 for r in Q]);u=np.array([(r['g']=='M').mean()>f for r in Q]);o.append(f'{n}: {u.sum()} pits, {d[u].mean() if u.any() else 0:+.3f} each, all {d.mean():+.4f}')
        print(f,nm,' | '.join(o))
for r in R:
    if (r['g']=='M').mean()>.6: print(r['s'],r['p']['t'][:10],round(r['p']['el']),r['p'].get('asp'),r['p']['r'],'raw M %.2f'%(r['g']=='M').mean(),'seen M %.2f'%(r['o']=='M').mean(),'MCseen %.2f'%np.isin(r['o'],['M','C']).mean(),'T<-.3 %.2f'%(r['T']<-.3).mean())
