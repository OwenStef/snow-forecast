from allp import *
print('\n=== BS'); CUT=dict(palisades=29,mammoth=34,heavenly=36,kirkwood=31,deervalley=28); av=pd.concat([pd.read_parquet('feat3_st.parquet')[['resort','day','avg']],pd.read_parquet('feat3_run.parquet').query('lead==1')[['resort','day','avg']]]).drop_duplicates(['resort','day'])
fo=lambda w,sd,k=15:(lambda u:np.random.default_rng(sd).permutation(len(u))[np.searchsorted(u,w)]%k)(np.unique(w))
A=D.reset_index(drop=True).merge(av,on=['resort','day'],how='left')
for sd in range(4):
    F=fo(A.wk.values,sd); p,u=shared(A,L,F); y=A.y.values; r='bigsky'; i=(A.lift==r).values; o=[f'seed {sd} bigsky beats {boot((u[i]-y[i])**2-(p[i]-y[i])**2,A.wk.values[i]):.3f} said {p[i].sum():.1f}/{y[i].sum()}']
    for r in ('mammoth','heavenly','kirkwood','deervalley'):
        i=(A.lift==r).values; a=A[i]; w=(a.avg.round()>=CUT[r]).values; yy=a.y.values; q=np.zeros(len(a))
        for k in np.unique(F[i]):
            t=F[i]!=k
            for s in(0,1): q[~t&(w==s)]=(yy[t&(w==s)].sum()+.5)/((t&(w==s)).sum()+1)
        o.append(f'{r} beats warning {boot((q-yy)**2-(p[i]-yy)**2,a.wk.values):.2f} ({((p[i]-yy)**2).mean():.4f} v {((q-yy)**2).mean():.4f})')
    print(' | '.join(o))
p,u=shared(A,L,fo(A.wk.values,0)); i=(A.lift=='bigsky').values; y=A.y.values; print('bigsky bins',[(n,int(y[i&c].sum()),int((i&c).sum())) for n,c in (('<10',p<.1),('10-30',(p>=.1)&(p<.3)),('30-50',(p>=.3)&(p<.5)),('50+',p>=.5))]); m=fit(A,L); print('final k,top',np.round(m[:2],3),'bigsky mid',round(m[2]['bigsky'],1))
q=g[(g.resort=='bigsky')].merge(f,on=['resort','day']); q['wk']=pd.to_datetime(q.day).dt.strftime('%G%V'); q['dec']=q.day>'2026-10'; h=q.groupby('lift').y.agg(['sum','size']); print(h.sort_values('sum',ascending=False).head(9).T.to_string()); L2=sorted(h[h['sum']>=10].index); t=q[q.lift.isin(L2)&~q.dec].reset_index(drop=True); z=q[q.lift.isin(L2)&q.dec]; F=folds(t.wk.values); pp,uu=shared(t,L2,F); y=t.y.values; m=fit(t,L2); e=pr(m,z); us=t.groupby('lift').y.mean(); print('k,top',np.round(m[:2],3))
for l in L2: i=(t.lift==l).values; j=(z.lift==l).values; v=z.y.values[j]; print(l,y[i].sum(),'/',i.sum(),'said',round(pp[i].sum(),1),'beats',boot((uu[i]-y[i])**2-(pp[i]-y[i])**2,t.wk.values[i]),'| Dec',v.sum(),'/',j.sum(),'said',round(e[j].sum(),1),round(((e[j]-v)**2).mean(),4),'usual',round(((us[l]-v)**2).mean(),4),'mid',round(m[2][l],1))
r=q[q.lift.isin(L2)]; m=fit(r,L2); print('FINAL lifts k,top',np.round(m[:2],3),{k:round(float(v),1) for k,v in m[2].items()})
