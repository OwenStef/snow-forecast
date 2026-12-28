import numpy as np,pandas as pd,os,sys
o=pd.read_parquet('obs.parquet').reset_index(drop=True);p=pd.read_csv('points.csv');ix=dict(zip(p.id,p.index));I=o.id.map(ix).values
tz={**{s:-8 for s in'WA OR CA NV'.split()},**{s:-7 for s in'ID UT AZ MT WY CO NM'.split()},**{s:-6 for s in'MN WI'.split()}}
o['tz']=o.state.map(tz).fillna(-5)
end=(pd.to_datetime(o.date.astype(str)).values.astype('datetime64[s]').astype('int64')//3600)+(o.time.str[:2].astype(int)-o.tz).astype(int).values
H=end[:,None]+np.arange(-23,1)[None]
def grid(m,f='fc'):
    z=np.load(f'{f}/{m}.npz');dt=int(z['dt']);s=dt//3600;t=z['t'];E=z['E'].copy();E[E<=-999]=0;return z,s,t//3600,E,len(t)
def stepP(A,s,t0,n):
    q=-(-H//s);q=q*s;k=np.clip(np.searchsorted(t0,q),0,n-1);ok=t0[k]==q;v=A[I[:,None],k]/s;return np.where(ok,v,np.nan)
def lin(A,s,t0,n):
    q=H//s*s;f=(H-q)/s;k=np.clip(np.searchsorted(t0,q),0,n-2);ok=(t0[k]==q)&(t0[k+1]==q+s);v=A[I[:,None],k]*(1-f)+A[I[:,None],k+1]*f;return np.where(ok,v,np.nan)
Ts,Ps,Rs=[],[],[];share=lambda t:np.clip((2.5-t)/2,0,1);rat=lambda t:np.clip(10-.55*t,8,18)
ms=[m for m in('ncep_nbm_conus','ncep_gfs013','ecmwf_ifs025','dwd_icon') if os.path.exists(f'fc/{m}.npz')];print(ms)
S=[];Wt={'ncep_nbm_conus':2.5,'ncep_gfs013':.8,'ecmwf_ifs025':.7,'dwd_icon':1};ws=[]
for m in ms:
    z,s,t0,E,n=grid(m);T=lin(z['temperature_2m'],s,t0,n)-.0065*(p.elev.values-E)[I][:,None];P=stepP(z['precipitation'],s,t0,n)
    Ts.append(T);Ps.append(P);Rs.append(lin(z['relative_humidity_2m'],s,t0,n));S.append(P/25.4*share(T)*rat(T));ws.append(Wt[m])
w=np.array(ws)[:,None,None];ok=np.isfinite(np.array(Ts)+np.array(Ps));w=w*ok;avg=lambda A:np.nansum(np.where(ok,A,0)*w,0)/w.sum(0)
snow,liq,T,R=avg(np.array(S)),avg(np.array(Ps))/25.4,np.nanmean(Ts,0),np.nanmean(Rs,0)   # what hours-REGION.json holds: average snow, water, temp
if os.path.exists('gust/fc/ecmwf_ifs025.npz'):
    z,s,t0,E,n=grid('ecmwf_ifs025','gust/fc');G=lin(z['wind_gusts_10m'],s,t0,n)*2.237
fw=liq*share(T);tot=fw.sum(1)
o['fsnow']=snow.sum(1);o['fwater']=liq.sum(1);o['frozen']=tot
o['sr']=np.where(tot>0,(fw*rat(T)).sum(1)/tot,np.nan);o['t']=np.where(tot>0,(fw*T).sum(1)/tot,np.nan);o['rh']=np.where(tot>0,(fw*R).sum(1)/tot,np.nan);o['g']=np.where(tot>0,(fw*G).sum(1)/tot,np.nan)
o['rain']=1-tot/o.fwater;o['west']=o.state.isin('WA OR CA ID NV UT AZ MT WY CO NM'.split());o.to_parquet('feat.parquet');print(len(o),o[['sr','t','rh','g','rain']].describe().round(2))
