from wfit import *
W=dict(mammoth=34,heavenly=36,kirkwood=31,deervalley=28); g=pd.read_parquet('labN.parquet'); g=g[g.resort.isin(W)&(g.insvc|g.wind|(g.h>0))].copy(); g['day']=g.day.dt.strftime('%Y-%m-%d'); g['y']=np.where(g.resort.isin(['mammoth','deervalley']),g.wind,g.h>0).astype(int)
C=['resort','day','mean','avg','u','v','w700']; f=pd.concat([pd.read_parquet('feat3_st.parquet')[C],pd.read_parquet('feat3_run.parquet').query('lead==1')[C]]).drop_duplicates(['resort','day'])
for r in W:
    q=g[g.resort==r]; d=q.groupby('day').agg(n=('y','sum'),k=('y','size')).reset_index().query('k>=3').merge(f[f.resort==r],on='day').dropna(subset=['mean','u','v']).reset_index(drop=True); d['y']=(d.n>=2).astype(int); d['wk']=pd.to_datetime(d.day).dt.strftime('%G%V'); dc=(d.day>'2026-10').values; y=d.y.values; G=d['mean'].values/10; A=d.w700.values/10
    M=dict(gust=np.c_[G],gustdir=np.c_[G,G*d.u,G*d.v],aloft=np.c_[G,A],aloftdir=np.c_[G,A,A*d.u,A*d.v]); F=folds(d.wk.values); P={k:cv(np.asarray(m,float),y,F) for k,m in M.items()}; w=(d.avg.round()>=W[r]).values; P['warn'],P['usual']=np.zeros(len(y)),np.zeros(len(y))
    for k in np.unique(F):
        t=F!=k; P['usual'][~t]=y[t].mean()
        for s in(0,1): i=(~t)&(w==s); P['warn'][i]=(y[t&(w==s)].sum()+.5)/((t&(w==s)).sum()+1)
    B={k:(p-y)**2 for k,p in P.items()}; print(r,f'{y.sum()}/{len(y)} days (Dec {y[dc].sum()}/{dc.sum()})',{k:round(b.mean(),4) for k,b in B.items()},'| Dec',{k:round(b[dc].mean(),4) for k,b in B.items()}); g_=d.wk.values
    print('   gust>warn',boot(B['warn']-B['gust'],g_),'gustdir>gust',boot(B['gust']-B['gustdir'],g_),'gustdir>warn',boot(B['warn']-B['gustdir'],g_),'aloftdir>gust',boot(B['gust']-B['aloftdir'],g_),'gust>usual',boot(B['usual']-B['gust'],g_),'sum',round(P['gust'].sum(),1))
