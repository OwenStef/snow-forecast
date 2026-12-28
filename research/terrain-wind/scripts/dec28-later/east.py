import sys,os; sys.path.insert(0,'.'); ck='check' in sys.argv
import numpy as np,pandas as pd,itertools; from build import MODELS,EL,p,file,hourly
from sklearn.cluster import KMeans
g=pd.read_parquet('obs/ghcn.parquet'); ix={a:i for i,a in enumerate(p.id)}; g=g[(g.ELEMENT=='SNOW')&g.ID.isin(ix)]; h=pd.to_numeric(g.OBS_TIME,errors='coerce').fillna(700); hr=(h//100+(h%100)/60).round().values; I=g.ID.map(ix).values
tzv=p.tz.values.astype(object); off=np.array([dict([('America/Chicago',6),('America/Denver',7)]).get(z,5) for z in tzv])[I]
u=((pd.to_datetime(g.DATE.astype(str))+pd.to_timedelta(hr+off,unit='h')-pd.Timedelta('24h')).values.astype('datetime64[s]').astype('int64')); y=g.DATA_VALUE.values/25.4
o=pd.DataFrame(dict(i=I,u=u,y=y)); o=o[o.y<=48].drop_duplicates(['i','u']).reset_index(drop=True); o['fold']=KMeans(40,n_init=3,random_state=0).fit_predict(np.c_[p.lat*69,p.lon*50])[o.i]%5
def el(E): return np.where(np.isfinite(E)&(E>-900),E,EL)
def series(m,s): # hourly mm and C at station height, first hours joined
    q={'icon':'dwd_icon','gem':'cmc_gem_gdps'}.get(m,m); z=dict(np.load(f'fc/st_{q}.npz'))
    if m=='ncep_nbm_conus':
        n=np.load('fc/st_nbm24.npz'); k=z['t']>n['t'].max(); z['t']=np.r_[n['t'],z['t'][k]]; z['p']=np.c_[n['p'],z['p'][:,k]]; z['c']=np.c_[n['c'],z['c'][:,k]]
    t0=z['t'];dt=int(z['dt'])//3600; j=np.minimum(np.searchsorted(t0,s),len(t0)-1); k=np.maximum(j-1,0); good=(t0[j]-s<dt*3600)&(t0[j]>=s); f=((s-t0[k])/(dt*3600)).clip(0,1).astype('f4'); x=np.where(good,z['p'][:,j]/dt,np.nan); t=np.where(good,z['c'][:,k]*(1-f)+z['c'][:,j]*f,np.nan) if dt>1 else np.where(good,z['c'][:,j],np.nan)
    return x.astype('f4'),(t+((el(z['E'])-EL)*.0065)[:,None]).astype('f4')
SP={'24-25':('2024-10-29','2025-05-02'),'25-26':('2025-10-29','2026-05-02'),'2024':('2024-02-03','2024-05-02')}
def inch(P1,t,E,r0,lo,sl=.55,cap=18): return P1/25.4*np.clip((E-t)/2,0,1)*np.clip(r0-sl*t,lo,cap)
PAR=[(2.5,10,8,.55,18)]+list(itertools.product((2,1.5,1,.5),(10,9,8,7),(5,),(.55,.8,1.1,1.4),(18,22)))
def winter(l,PARS): # per observer day: average inches for each parameter set, plus water and temperature
    a,b=SP[l]; s=pd.date_range(a,b,freq='h').astype('datetime64[s]').astype('int64').values; d=o[(o.u>=s[0])&(o.u+86400<=s[-1])].reset_index(drop=True); j=((d.u-s[0])//3600).values; i=d.i.values; S=np.zeros((len(PARS),len(d)));n=np.zeros(len(d)); W=np.zeros(len(d)); TT=np.zeros(len(d))
    c=lambda v:np.concatenate([np.zeros((len(v),1)),np.cumsum(np.nan_to_num(v),1,dtype='f8')],1); D=lambda C:C[i,j+25]-C[i,j+1]
    for m in MODELS:
        x,t=series(m,s); f=np.isfinite(x)&np.isfinite(t); ok=D(c(f*1.))==24; n+=ok; W+=np.where(ok,D(c(x)),0); TT+=np.where(ok,D(c(x*t)),0)
        for q,P in enumerate(PARS): S[q]+=np.where(ok,D(c(inch(x,t,*P))),0)
    k=n>=8; d=d[k].reset_index(drop=True); d['w']=(W/n)[k]/25.4; d['t']=(TT/np.maximum(W,1e-3))[k]; return d,(S/n)[:,k]
def sk(v,y,T=4): h=((v>=T)&(y>=T)).sum(); f=((v>=T)&(y<T)).sum(); m=((v<T)&(y>=T)).sum(); q=(h+f)*(h+m)/len(y); return (h-q)/(h+f+m-q)
def rep(l,y,x,c,day,T=4):
    e,e0=abs(c-y),abs(x-y); u,ii=np.unique(day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); z=100*(np.bincount(ii,e)[r].sum(1)/np.bincount(ii,e0)[r].sum(1)-1); S=(y>=T)|(x>=T)|(c>=T)
    def et(v): h=((v>=T)&(y>=T)).sum(); f=((v>=T)&(y<T)).sum(); m=((v<T)&(y>=T)).sum(); q=(h+f)*(h+m)/len(y); return f'{(h-q)/(h+f+m-q):.3f} ({h}/{f})'
    print(f'{l:26s} n{len(y)} miss {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) sq {100*((e**2).mean()/(e0**2).mean()-1):+.1f}% big {100*(e[S].sum()/e0[S].sum()-1):+.1f}% (n{S.sum()}) skill4 {et(x)}->{et(c)} total {100*(x.sum()/y.sum()-1):+.0f}->{100*(c.sum()/y.sum()-1):+.0f}%',flush=True)
if __name__=='__main__':
    d,S=winter('24-25',PAR); y,x=d.y.values,S[0]; day=d.u.values//86400; big=lambda c:(y>=4)|(x>=4)|(c>=4); print('days',len(d),'total ours/measured',x.sum()/y.sum())
    for a,b in((-40,-6),(-6,-3),(-3,-1),(-1,0),(0,1),(1,2),(2,4),(4,30)): k=((d.t>a)&(d.t<=b)&(d.w>.02)).values; print(f'  {a} to {b} C: measured {y[k].sum():.0f} ours {x[k].sum():.0f} ratio {x[k].sum()/max(y[k].sum(),1):.2f}')
    for r in p.reg.unique(): k=p.reg.values[d.i]==r; print('  ',r,round(x[k].sum()/y[k].sum(),2))
    def best(k): # lowest squared miss with average and big-day miss not higher
        out=[]; e0=abs(x-y); sk0=sk(x[k],y[k])
        for q,P in enumerate(PAR):
            c=S[q]; e=abs(c-y); b=big(c)&k
            if e[k].mean()<=e0[k].mean() and e[b].sum()<=e0[b].sum() and sk(c[k],y[k])>=sk0: out.append(((e[k]**2).mean()/(e0[k]**2).mean(),q))
        return sorted(out)
    B=best(np.ones(len(d),bool)); print('top',[(PAR[q],round(v-1,3)) for v,q in B[:8]]); c=x.copy()
    for f in range(5): q=best((d.fold!=f).values)[0][1]; k=(d.fold==f).values; c[k]=S[q][k]; print('fold',f,PAR[q])
    rep('24-25 areas held out',y,x,c,day); rep('24-25 pick',y,x,S[B[0][1]],day); 
    c=S[B[0][1]]
    for a,b in((-40,-6),(-6,-3),(-3,-1),(-1,0),(0,1),(1,2),(2,30)): k=((d.t>a)&(d.t<=b)&(d.w>.02)).values; print(f'  {a} to {b}: {x[k].sum()/y[k].sum():.2f} -> {c[k].sum()/y[k].sum():.2f}')
    np.save('out/pick.npy',np.array(PAR[B[0][1]]))
