import pandas as pd,numpy as np
from lib import W1,mix,MODELS
from scipy.optimize import minimize
from sklearn.cluster import KMeans
from sklearn.ensemble import HistGradientBoostingRegressor as HG
p=pd.read_csv('points.csv'); g=pd.read_parquet('obs/ghcn.parquet'); ix={a:i for i,a in enumerate(p.id)}; g=g[(g.ELEMENT=='SNOW')&g.ID.isin(ix)]; h=pd.to_numeric(g.OBS_TIME,errors='coerce').fillna(700); hr=(h//100+(h%100)/60).round(); i=g.ID.map(ix).values; dt=pd.to_datetime(g.DATE.astype(str))
u=(dt+pd.to_timedelta(hr+np.where(p.lon.values[i]<-114.5,8,7),unit='h')-pd.Timedelta('24h')).astype('datetime64[s]').astype('int64').values; s=np.load('out/B_time.npy'); j=np.searchsorted(s,u); ok=j+24<len(s); ok[ok]=(s[j[ok]]==u[ok])&(s[j[ok]+24]-s[j[ok]]==86400); i,j,dt=i[ok],j[ok],dt[ok]; y=g.DATA_VALUE.values[ok]/25.4; R=np.full((len(y),11,3),np.nan)
for k,m in enumerate(MODELS):
    c=np.load(f'out/B_{m}.npy',mmap_mode='r'); n=np.load(f'out/Bn_{m}.npy'); f=n[i,j+24]-n[i,j]==24
    for q in range(3): R[:,k,q]=np.where(f,c[q][i,j+24]-c[q][i,j],np.nan)
k=(np.isfinite(R[:,:,0]).sum(1)>=8)&(y<=60); M=mix(R,W1); d=pd.DataFrame(dict(i=i,day=dt.values,y=y,W=M[:,0]/25.4,S=M[:,1]/25.4,I=M[:,2]))[k].reset_index(drop=True); d['win']=np.where(d.day<pd.Timestamp('2025-07-01'),0,1); d['mo']=d.day.dt.strftime('%y-%m'); d['r0']=np.where(d.S>.002,d.I/np.maximum(d.S,1e-6),12.).clip(8,18); d['z']=(p.elev.values[d.i]-2100)/600
d['f']=np.where(p.km.values[d.i]<=5,p.f.values[d.i]/1.08,1.); d['f1']=np.where(p.km.values[d.i]<=5,p.f.values[d.i],1.08); d['grp']=KMeans(40,n_init=3,random_state=0).fit_predict(np.c_[p.lat*69,p.lon*52])[d.i]; pg=np.random.default_rng(2).permutation(40)%5; d['fold']=pg[d.grp]; d['big']=(d.y>=6)|(d.I>=6); d['lat'],d['lon'],d['m']=p.lat.values[d.i],p.lon.values[d.i],d.day.dt.month
def J(n,t,v):
    S=np.maximum(t.S.values,1e-4)
    if n=='J1': return v[0]*t.I.values
    x=S*t.f.values**(v[4] if n=='J4' else 0); q=np.log(12.*v[0])+v[1]*np.log(x/.5)+v[2]*np.log(t.r0.values/12)+np.log(.5)
    if n in('J3','J4'): q=q+v[3]*t.z.values
    return np.where(t.S.values>.002,np.exp(q),t.I.values)
START={'J1':[1.],'J2':[1.,1.,1.],'J3':[1.,1.,1.,0.],'J4':[1.,1.,1.,0.,1.]}
def loss(c,t,b0,b1): e=abs(c-t.y.values); return .5*(e.mean()/b0+e[t.big.values].mean()/b1)
def fit(n,t):
    e=abs(t.I-t.y); a,b=e.mean(),e[t.big].mean()
    if n=='J5':
        w=np.where(t.big,.5/b/t.big.sum(),0)+.5/a/len(t); return HG(loss='absolute_error',max_iter=150,learning_rate=.06,max_leaf_nodes=8,min_samples_leaf=150,l2_regularization=10,random_state=0).fit(t[FE],t.y-t.I,sample_weight=w/w.mean())
    return minimize(lambda v:loss(J(n,t,v),t,a,b),START[n],method='Nelder-Mead',options=dict(maxiter=600,xatol=.002,fatol=1e-5)).x
FE=['S','W','I','r0','z','f','m','lat','lon']; pred=lambda n,t,m:np.maximum(t.I.values+m.predict(t[FE]),0) if n=='J5' else J(n,t,m)
def rep(nm,t,c):
    e,e0=abs(c-t.y.values),abs(t.I.values-t.y.values); b=t.big.values; dd=e-e0; u,ii=np.unique(t.day.values[b],return_inverse=True); A=np.bincount(ii,dd[b]); C=np.bincount(ii,e0[b]); r=np.random.default_rng(0).integers(0,len(u),(5000,len(u))); q=100*A[r].sum(1)/C[r].sum(1); s=pd.DataFrame(dict(i=t.i.values[b],d=dd[b],n=1)).groupby('i').sum(); s3=s[s.n>=3]; top=s.n.nlargest(2).index; kk=b&~t.i.isin(top).values; Y=t.y.values; X=t.I.values
    mo=pd.DataFrame(dict(m=t.mo.values[b],d=dd[b])).groupby('m').d.sum(); print(f'{nm:16s} all {100*(e.mean()/e0.mean()-1):+5.1f}% | 6in+ {100*dd[b].sum()/e0[b].sum():+5.1f}% ({np.quantile(q,.025):+.1f} to {np.quantile(q,.975):+.1f}; lower in {(q<0).mean():.0%}) | without top 2 places {100*dd[kk].sum()/e0[kk].sum():+5.1f}% | 6in+ total {100*(X[b].sum()/Y[b].sum()-1):+.0f} -> {100*(c[b].sum()/Y[b].sum()-1):+.0f}%, all {100*(X.sum()/Y.sum()-1):+.0f} -> {100*(c.sum()/Y.sum()-1):+.0f}% | places better {(s3.d<0).mean():.0%} of {len(s3)} | months {(mo<0).sum()}/{len(mo)}')
if __name__=='__main__':
    import sys
    a,b=d[d.win==0].copy(),d[d.win==1].copy(); print('rows',len(a),len(b),'places',d.i.nunique(),'6in+ days',a.big.sum(),b.big.sum(),'miss on them',abs(a.I-a.y)[a.big].mean().round(2),abs(b.I-b.y)[b.big].mean().round(2)); print('\nWINTER 2024-25, groups held out')
    P={n:np.zeros(len(a)) for n in('J1','J2','J3','J4','J5')}; sc={}
    for n in P:
        for q in range(5): te=(a.fold==q).values; P[n][te]=pred(n,a[te],fit(n,a[~te]))
        e=abs(a.I-a.y); sc[n]=100*(loss(P[n],a,e.mean(),e[a.big].mean())-1); rep(n,a,P[n])
    rep('water only',a,a.I.values*a.f1.values); print('target score, % against today',{n:round(v,2) for n,v in sc.items()}); lo=min(sc.values()); pick=next(n for n in P if sc[n]<=lo+.5); print('PICK',pick,'' if pick=='J5' else np.round(fit(pick,a),3))
    if 'check' in sys.argv:
        print('\nWINTER 2025-26, once'); 
        for n in dict.fromkeys([pick]+list(P)):
            c=np.zeros(len(b))
            for q in range(5): te=(b.fold==q).values; c[te]=pred(n,b[te],fit(n,a[a.fold!=q]))
            rep(('* ' if n==pick else '  ')+n,b,c)
            if n==pick: near=b.f.values!=1; rep('  near SNOTEL',b[near],c[near]); hi=(b.z>.66).values; rep('  above 8200 ft',b[hi],c[hi])
