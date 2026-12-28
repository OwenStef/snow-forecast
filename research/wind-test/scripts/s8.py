from sb2 import *
print('\n=== S8'); S=pd.concat([pd.read_parquet('s7.parquet'),pd.read_parquet('s6.parquet')]); R=pd.concat([pd.read_parquet('s7r.parquet'),pd.read_parquet('s6r.parquet')]); CUT=dict(mammoth=34,heavenly=36)
A=pd.concat([pd.read_parquet('feat3_st.parquet')[['resort','day','avg']],pd.read_parquet('feat3_run.parquet').query('lead==1')[['resort','day','avg']]]).drop_duplicates(['resort','day']); ax=pd.read_parquet('feat3_run.parquet')[['resort','day','lead','avg']]
P=['kirkwood','mammoth','snowbird','parkcity','heavenly','jacksonhole']; q=gw[gw.resort.isin(P)].groupby(['resort','day']).agg(n=('y','sum'),k=('y','size')).reset_index().query('k>=3').merge(X,on=['resort','day']); m=ga[ga.resort=='mountsnow'].groupby(['resort','day']).agg(n=('y','sum'),k=('y','size'),x=('x','first')).reset_index().query('k>=3')
q=pd.concat([q,m]).merge(S,on=['resort','day']).merge(A,on=['resort','day'],how='left').dropna(subset=['x','snow']).reset_index(drop=True); q['y']=(q.n>=2).astype(int); q['lift']=q.resort; q['e']=snow(q); w=pd.to_datetime(q.day).dt.strftime('%G%V').values; L=sorted(q.lift.unique()); y=q.y.values
def run(sd):
    F=fo(w,sd); a,b=np.zeros(len(q)),np.zeros(len(q))
    for f in np.unique(F):
        i=F!=f; a[~i]=pp(ft(q[i],L),q[~i]); tr=q[i]
        for r in L:
            j=~i&(q.lift==r).values; t=tr[tr.lift==r]
            if r in CUT: u=[(t.y[(t.avg.round()>=CUT[r])==s].sum()+.5)/(((t.avg.round()>=CUT[r])==s).sum()+1) for s in(False,True)]; b[j]=np.where(q.avg[j].round()>=CUT[r],u[1],u[0])
            else: b[j]=t.y.mean()
    return f'{sd}: '+' | '.join(f'{r} {((a[i]-y[i])**2).mean():.4f} v {((b[i]-y[i])**2).mean():.4f} better {boot((b[i]-y[i])**2-(a[i]-y[i])**2,w[i]):.2f} said {a[i].sum():.0f}/{y[i].sum()}' for r in L for i in [(q.lift==r).values])
for o in Parallel(4)(delayed(run)(s) for s in range(4)): print(o)
m=ft(q,L); print(m[:3],{k:round(float(v),1) for k,v in m[3].items()})
t=q[q.day<'2026-10']; m=ft(t,L)
for r in('mammoth','jacksonhole','mountsnow'):
    z=q[(q.day>'2026-10')&(q.lift==r)]; print(r,'Dec',((pp(m,z)-z.y)**2).mean().round(4),'usual',((t.y[t.lift==r].mean()-z.y)**2).mean().round(4),pp(m,z).sum().round(1),z.y.sum())
