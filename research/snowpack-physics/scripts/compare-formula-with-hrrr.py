import json,numpy as np
D=json.load(open('d.json'));es=lambda t:6.1078*np.exp(17.08*t/(234.2+t))
R=[]
for k,s in D.items():
    for y,w in s['wx'].items():
        a={v:np.array([np.nan if q is None else q for q in w[v]],float) for v in('ta','td','lw','cc','rh','sw')}
        n=min(map(len,a.values()));T=a['ta'][:n]+273.15;e=es(np.minimum(a['ta'],a['td']))[:n];c=np.clip(a['cc'][:n]/100,0,1)
        f=((.23+.484*(e*100/T)**.125)*(1-c*c)+.976*c*c)*5.67e-8*T**4
        mo=((np.arange(n)/730.5).astype(int))
        R.append((k,y,f,a['lw'][:n],c,mo,s['elev'],a['ta'][:n]))
F=np.concatenate([r[2] for r in R]);L=np.concatenate([r[3] for r in R]);C=np.concatenate([r[4] for r in R]);M=np.concatenate([r[5] for r in R]);Ta=np.concatenate([r[7] for r in R])
ok=np.isfinite(F+L);print('hours',ok.sum(),'formula - HRRR W/m2 mean %.1f'%(F-L)[ok].mean(),'HRRR mean %.0f'%L[ok].mean())
for lo,hi in((0,.05),(.05,.5),(.5,.95),(.95,1.01)):
    q=ok&(C>=lo)&(C<hi);print('cloud %.2f-%.2f share %.2f bias %.1f'%(lo,hi,q.sum()/ok.sum(),(F-L)[q].mean()))
for m in range(8):q=ok&(M==m);print('month',(10+m-1)%12+1,'%.1f'%(F-L)[q].mean(),end=' ')
print();print('effective emissivity when overcast HRRR %.3f'%np.nanmean((L/(5.67e-8*(Ta+273.15)**4))[C>.95]),'clear %.3f formula clear %.3f'%(np.nanmean((L/(5.67e-8*(Ta+273.15)**4))[C<.05]),np.nanmean((F/(5.67e-8*(Ta+273.15)**4))[C<.05])))
