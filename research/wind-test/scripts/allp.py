# every mountain in one model: shared steepness and ceiling, own level
from ne2 import *; from pool2 import A as E
print('\n=== ALL'); W=['palisades','mammoth','heavenly','kirkwood','deervalley','northstar','crystal','stevenspass','snowbird','parkcity','jacksonhole','bigsky','breckenridge','keystone','copper','steamboat','crestedbutte','aspenhighlands','aspenmountain','beavercreek','solitude']
g=pd.read_parquet('labN.parquet'); g=g[g.resort.isin(W)&(g.insvc|g.wind|(g.h>0))].copy(); g['day']=g.day.dt.strftime('%Y-%m-%d'); g['y']=np.where(g.resort.isin(['mammoth','deervalley','palisades']),g.wind,g.wind|(g.h>0)).astype(int)
f=pd.concat([pd.read_parquet('feat3_st.parquet')[['resort','day','mean']],pd.read_parquet('feat3_run.parquet').query('lead==1')[['resort','day','mean']]]).drop_duplicates(['resort','day']).rename(columns={'mean':'x'})
d=g.groupby(['resort','day']).agg(n=('y','sum'),k=('y','size')).reset_index().query('k>=3').merge(f,on=['resort','day']); d['y']=(d.n>=2).astype(int); d['wk']=pd.to_datetime(d.day).dt.strftime('%G%V'); d['dec']=d.day>'2026-10'; e=E.assign(x=np.where(E.dec&E.x1.notna(),E.x1,E.x)); D=pd.concat([d,e[['resort','day','n','k','x','y','wk','dec']]]).dropna(subset=['x']); h=D[~D.dec].groupby('resort').y.sum(); D=D[D.resort.isin(h[h>=8].index)]; D['lift']=D.resort
t=D[~D.dec].reset_index(drop=True); z=D[D.dec]; L=sorted(t.lift.unique()); F=folds(t.wk.values); y=t.y.values; p,u=shared(t,L,F); s=np.zeros(len(t))
for r in L: i=(t.lift==r).values; s[i],_=shared(t[i].reset_index(drop=True),[r],F[i])
m=fit(t,L); q=pr(m,z); us=z.lift.map(t.groupby('lift').y.mean()).values; print('k,top',np.round(m[:2],3),'pooled',round(((p-y)**2).mean(),4),'own',round(((s-y)**2).mean(),4),'usual',round(((u-y)**2).mean(),4),'pooled better',boot((s-y)**2-(p-y)**2,t.wk.values)); O=[]
for l in L:
    i=(t.lift==l).values; j=(z.lift==l).values; v=z.y.values[j]; O.append(dict(l=l,n=i.sum(),holds=y[i].sum(),said=round(p[i].sum(),1),beats=boot((u[i]-y[i])**2-(p[i]-y[i])**2,t.wk.values[i]),pool_better=boot((s[i]-y[i])**2-(p[i]-y[i])**2,t.wk.values[i]),dec=f'{v.sum()}/{j.sum()} said {q[j].sum():.1f}',db=round(((q[j]-v)**2).mean(),4) if j.any() else None,du=round(((us[j]-v)**2).mean(),4) if j.any() else None,mid=round(m[2][l],1)))
print(pd.DataFrame(O).sort_values('holds',ascending=False).to_string())
