import numpy as np,pandas as pd,os,sys
from build import MODELS,EL,p,file
from concurrent.futures import ProcessPoolExecutor as PE
o=pd.read_parquet('obs/d.parquet').rename(columns={'station':'st','day':'date','max_temp_f':'TMAX','min_temp_f':'TMIN'}); ix={a:i for i,a in enumerate(p.id)}; o['i']=o.st.map(ix); o=o[o.i.notna()&o.TMAX.notna()&o.TMIN.notna()]; o['i']=o.i.astype(int); o['date']=o.date.astype(str)
o['z']=np.where(p.net.str[:2].values[o.i]=='AZ','America/Phoenix',np.where(p.lon.values[o.i]<-114.5,'America/Los_Angeles','America/Denver'))
o=o[o.TMAX.between(-40,110)&o.TMIN.between(-50,85)&(o.TMAX-o.TMIN<70)&(o.TMAX-o.TMIN>.5)]; o=o.groupby('z',group_keys=False)[o.columns.tolist()].apply(lambda g:g.assign(u=pd.to_datetime(g.date).dt.tz_localize(g.z.iloc[0]).dt.tz_convert('UTC').dt.tz_localize(None).astype('datetime64[s]').astype('int64')))
o=o.reset_index(drop=True); F=o.date>='2026-07-01'
def el(E): return np.where(np.isfinite(E)&(E>-900),E,EL)
def st(m):
    q={'icon':'dwd_icon','gem':'cmc_gem_gdps'}.get(m,m); z=np.load(f'fc/st_{q}.npz'); t,c,E=z['t'],z['c'],el(z['E']); dt=int(z['dt']); n=86400//dt; W=o[~F]; r=np.full((len(W),2),np.nan,'f4'); j=np.searchsorted(t,W.u.values); ok=(j+n<len(t)); ok[ok]=(t[j[ok]+n]-t[j[ok]]==86400)&(t[j[ok]]-W.u.values[ok]<dt)
    # values from start to end of the day
    I=W.i.values[ok]; J=j[ok]; b=np.stack([c[I,J+k] for k in range(n+1)]); r[ok,0],r[ok,1]=b.max(0),b.min(0); d=(E-EL)[W.i.values]; return m,(r+(d*.0065)[:,None])*1.8+32,d
def isd(a):
    m,d=a; q=file(m,d); day=pd.Timestamp(d); out=[]
    if not q: return m,d,None
    z=np.load(f'fc/{q}_{d}.npz'); hr,t=(z['th'],z['t']) if 'th' in z else (z['hr'],z['t']); E=el(np.load(f'fc/cell_{q}.npz')['E']); D=E-EL; base=int(day.timestamp()); h=np.arange(0,97); tt=np.full((len(EL),97),np.nan,'f4'); k=np.clip(np.searchsorted(hr,h),1,len(hr)-1); f=np.clip((h-hr[k-1])/(hr[k]-hr[k-1]),0,1); tt=t[:,k-1]*(1-f)+t[:,k]*f; tt[:,h>hr[-1]]=np.nan
    for L in(1,2,3):
        W=o[F&(o.date==f'{day+pd.Timedelta(days=L-1):%Y-%m-%d}')]; a0=(W.u.values-base)//3600; I=W.i.values; b=np.stack([tt[I,a0+x] for x in range(25)]) if len(W) else np.zeros((25,0)); out.append(pd.DataFrame(dict(row=W.index,L=L,m=m,hi=(b.max(0)+D[I]*.0065)*1.8+32,lo=(b.min(0)+D[I]*.0065)*1.8+32)))
    return m,d,pd.concat(out)
if __name__=='__main__':
    W=o[~F].copy()
    with PE(3) as ex:
        for m,r,d in ex.map(st,MODELS): W['h_'+m],W['l_'+m]=r[:,0],r[:,1]; W['d_'+m]=d
        W.to_parquet('out/tw.parquet'); print(len(W),flush=True)
        days=[f'{d:%Y%m%d}' for d in pd.date_range('2026-09-26','2026-12-26')]; r=[x for _,_,x in ex.map(isd,[(m,d) for m in MODELS for d in days],chunksize=8) if x is not None]
    r=pd.concat(r); q=r.pivot(index=['L','row'],columns='m',values=['hi','lo']); q.columns=[('h_' if a=='hi' else 'l_')+b for a,b in q.columns]; q=q.reset_index(); x=q.merge(o,left_on='row',right_index=True); 
    dd=W.drop_duplicates('i').set_index('i')[['d_'+m for m in MODELS]]; x=x.join(dd,on='i'); x.to_parquet('out/tf.parquet'); print(len(x))
