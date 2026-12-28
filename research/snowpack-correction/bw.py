# winters: one row per measured 24 h, with each model's water, snow water and inches in the same hours
import numpy as np,pandas as pd,pickle,os,glob
from wj import P,G,snow,keep,M
from zoneinfo import ZoneInfo
from concurrent.futures import ProcessPoolExecutor
S=pd.read_pickle('S.pkl');ix={i:k for k,i in enumerate(S.id)};sel=set(keep.tolist());A0=int(pd.Timestamp('2024-10-01').timestamp());NH=(pd.Timestamp('2026-06-02')-pd.Timestamp('2024-10-01')).days*24
def obs():
    a=pd.read_pickle('wawdb.pkl');a['d']=pd.to_datetime(a.date.str[:10]);a['k']=a.id.map(ix);a['v']=a.v.astype(float);out=[]
    p=a.pivot_table(index=['k','d'],columns='el',values='v').unstack('k').asfreq('D');tz=S.tz.values
    D={e:(p[e]-p[e].shift(1)) for e in('PREC','WTEQ','SNWD')};D['PREC']=D['PREC'].where((D['PREC']>-.4)&(D['PREC']<9)).clip(lower=0);D['WTEQ']=D['WTEQ'].where(D['WTEQ'].abs()<9);D['SNWD']=D['SNWD'].where(D['SNWD'].abs()<60)
    r=pd.concat([D['PREC'].stack().rename('PRCP'),D['WTEQ'].stack().rename('dW'),D['SNWD'].stack().rename('dH'),p['SNWD'].shift(1).stack().rename('H0'),p['TAVG'].stack().rename('T')],axis=1).reset_index()
    z=np.where(np.isfinite(tz[r.k]),tz[r.k],-8);r['t0']=(r.d.astype('datetime64[s]').astype('int64')-z*3600).astype(int);r['src']='snotel'
    g=pd.read_csv('dl/wghcn.csv',header=None,names='id date el v m q s t'.split(),dtype=str);g=g[g.q.isna()&g.el.isin(['PRCP','SNOW'])&(g.m!='P')]
    g['h']=pd.to_numeric(g.t,errors='coerce');q=g.pivot_table(index=['id','date'],columns='el',values='v',aggfunc='first').reset_index();h=g.groupby(['id','date']).h.first();q['h']=h.reindex(pd.MultiIndex.from_frame(q[['id','date']])).values;t0=[]
    for i,dt,x in zip(q.id,q.date,q.h):
        k=ix[i];b=pd.Timestamp(dt)
        if i.startswith('USW') or x in(0,2400):e=b.timestamp()+86400+round(-S.lon[k]/15)*3600
        elif x==x and x<=2400:e=round((b+pd.Timedelta(minutes=x//100*60+x%100)).tz_localize(ZoneInfo(S.rtz[k]),ambiguous=True,nonexistent='shift_forward').timestamp()/3600)*3600
        else:e=np.nan
        t0.append(e-86400)
    q['t0']=t0;q=q[q.t0.notna()].copy();q['k']=q.id.map(ix);q['PRCP']=q.PRCP.astype(float)/254;q['SNOW']=q.SNOW.astype(float)/25.4;q['src']='gauge'
    o=pd.concat([r[['k','t0','src','PRCP','dW','dH','H0','T']],q[['k','t0','src','PRCP','SNOW']]]);o=o[o.k.isin(sel)];o['t0']=o.t0.astype(int)
    return o.reset_index(drop=True)
def series(m,v):
    nx,L,dt=M[m];o=np.full((len(keep),NH),np.nan,np.float32)
    for f in glob.glob(f'wj/{m}_{v}_*.npy'):
        c=int(f.split('_')[-1][:-4]);x=np.load(f);t=c*L*dt+np.arange(L)*dt;n=dt//3600
        for s in range(n):   # a value covers the dt hours that END at its stamp; o[:,h] = the hour from A0+h to A0+h+1
            j=(t-A0)//3600-1-s;ok=(j>=0)&(j<NH);o[:,j[ok]]=x[:,ok]/(n if v=='precipitation' else 1)
    return o
if __name__=='__main__':
    o=obs();o.to_pickle('wobs_all.pkl');w=o[(o.t0>=A0)&(o.t0<A0+(NH-24)*3600)].reset_index(drop=True);pos={k:n for n,k in enumerate(keep)};i=w.k.map(pos).values;j=((w.t0-A0)//3600).values
    T=series('ncep_nbm_conus','temperature_2m');E=G['ncep_nbm_conus'][2][snow][keep];T=T+((E-S.elev.values[keep])*.0065)[:,None];sh=np.clip((2.5-T)/2,0,1);ra=np.clip(10-.55*T,8,18)
    def win(h):
        c=np.c_[np.zeros(len(h)),np.cumsum(h.astype(np.float64),1)];n=np.c_[np.zeros(len(h)),np.cumsum(np.isnan(h),1)];c=np.c_[np.zeros(len(h)),np.cumsum(np.nan_to_num(h).astype(np.float64),1)];return np.where(n[i,j+24]-n[i,j]>0,np.nan,c[i,j+24]-c[i,j])
    for m in M:
        p=series(m,'precipitation')/25.4;w['P_'+m]=win(p).astype(np.float32);w['W_'+m]=win(p*sh).astype(np.float32);w['I_'+m]=win(p*sh*ra).astype(np.float32);print(m,round(float(w['P_'+m].notna().mean()),2),flush=True)
    w['Tf']=win(T)/24;w.to_pickle('winters.pkl');print(len(w),w.src.value_counts().to_dict())
