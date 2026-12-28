from wfit import *; from scipy.optimize import minimize
def data():
    a=pd.read_pickle('W.pkl'); a=a[a.resort=='palisades'][['lift','day','y','gmean','dir','s700','wk']].copy(); a['day']=a.day.astype(str).str[:10]; d=pd.to_datetime(a.day); a['win']=d.dt.year-(d.dt.month<8)
    a=a[a.win>=2021]; f=pd.read_parquet('feat3_st.parquet'); f=f[(f.resort=='palisades')&(f.lead==0)][['day','mean','avg','g_nbm','g_hrrr']]; r=pd.read_parquet('feat3_run.parquet'); r=r[(r.resort=='palisades')&(r.lead==1)][['day','mean','avg','g_nbm','g_hrrr']]
    f=pd.concat([f,r]).drop_duplicates('day'); f['day']=f.day.astype(str).str[:10]; a=a.merge(f,on='day',how='left')
    q=a.drop_duplicates('day'); X=lambda q:np.c_[np.ones(len(q)),q.gmean,q.s700,q.gmean*np.sin(np.radians(q.dir)),q.gmean*np.cos(np.radians(q.dir))]
    k=q['mean'].notna()&q.gmean.notna()&q.s700.notna()&(q.win<2026); b=np.linalg.lstsq(X(q[k]),q['mean'][k],rcond=None)[0]; e=X(q[k])@b; print('steady from HRRR: days',k.sum(),'r',round(np.corrcoef(e,q['mean'][k])[0,1],3),'miss',round(np.std(e-q['mean'][k]),1))
    a['est']=X(a)@b; a['real']=a['mean'].notna(); a['x']=a['mean'].fillna(a.est); return a[a.x.notna()].reset_index(drop=True)
sg=lambda z:1/(1+np.exp(-z))
def fit(q,L,top=None,tau=1.5):   # shared k and top, own mid per lift
    I=q.lift.map({l:i for i,l in enumerate(L)}).values; x=q.x.values; y=q.y.values; n=len(L)
    def f(t):
        T=sg(t[1]); e=t[0]*(x-t[2+I]*10); s=sg(e); p=np.clip(T*s,1e-5,1-1e-5); m=t[2:]; g=-(y/p-(1-y)/(1-p)); v=(g*T*s*(1-s)); mm=m-m.mean()
        G=np.r_[(v*(x-t[2+I]*10)).sum(),(g*s*T*(1-T)).sum()+(t[1]-1.2)*2,np.bincount(I,-v*t[0]*10,n)+mm/tau**2]
        return -(y*np.log(p)+(1-y)*np.log(1-p)).sum()+(mm**2).sum()/2/tau**2+(t[1]-1.2)**2,G
    t=minimize(f,np.r_[.25,1.2,np.full(n,3.)],jac=True,method='L-BFGS-B',bounds=[(.05,1),(-1,4)]+[(0,9)]*n).x; return t[0],sg(t[1]),dict(zip(L,t[2:]*10))
pr=lambda m,q:m[1]*sg(m[0]*(q.x-q.lift.map(m[2]))).values
