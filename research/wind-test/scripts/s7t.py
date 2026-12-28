from sb2 import *; from allp import D as D0
print('\n=== S7'); S=pd.read_parquet('s7.parquet'); R=pd.read_parquet('s7r.parquet'); CUT=dict(mammoth=34,heavenly=36,kirkwood=31)
av=pd.concat([pd.read_parquet('feat3_st.parquet')[['resort','day','avg']],pd.read_parquet('feat3_run.parquet').query('lead==1')[['resort','day','avg']]]).drop_duplicates(['resort','day']); xr=XR.copy(); ax=pd.read_parquet('feat3_run.parquet')[['resort','day','lead','avg']]
xr=pd.concat([xr,ahead(1).query("resort=='mountsnow'").rename(columns={'x1':'x'}).assign(lead=1)]) if 'mountsnow' not in set(xr.resort) else xr
def go(r):
    if r=='mountsnow': q=ga[ga.resort==r].groupby('day').agg(n=('y','sum'),k=('y','size'),x=('x','first')).reset_index().query('k>=3')
    else: q=gw[gw.resort==r].groupby('day').agg(n=('y','sum'),k=('y','size')).reset_index().query('k>=3').merge(X[X.resort==r],on='day')
    q['resort']=r; q['y']=(q.n>=2).astype(int); q=q.merge(S,on=['resort','day']).merge(av,on=['resort','day'],how='left').dropna(subset=['x','snow']).reset_index(drop=True); q['lift']='A'; q['e']=snow(q); w=pd.to_datetime(q.day).dt.strftime('%G%V').values; y=q.y.values; O=[f'\n## {r} {y.sum()}/{len(y)} Dec {q.y[q.day>"2026-10"].sum()}/{(q.day>"2026-10").sum()}']
    live=lambda q:.876*sg(.167*(q.x-25)).values
    def base(tr,te):
        if r=='palisades': return live(te)
        if r in CUT:
            a=(tr.avg.round()>=CUT[r]).values; b=(te.avg.round()>=CUT[r]).values; u=[(tr.y[a==s].sum()+.5)/((a==s).sum()+1) for s in(0,1)]; return np.where(b,u[1],u[0])
        return np.full(len(te),tr.y.mean())
    for sd in range(4):
        F=fo(w,sd); a,b,g=(np.zeros(len(q)) for _ in range(3))
        for f in np.unique(F): i=F!=f; a[~i]=pp(ft(q[i],['A']),q[~i]); g[~i]=pp(ft(q[i],['A'],False),q[~i]); b[~i]=base(q[i],q[~i])
        O.append(f'{sd}: snow {((a-y)**2).mean():.4f} gust {((g-y)**2).mean():.4f} now {((b-y)**2).mean():.4f} | beats now {boot((b-y)**2-(a-y)**2,w):.3f} beats gust {boot((g-y)**2-(a-y)**2,w):.3f} | gust beats now {boot((b-y)**2-(g-y)**2,w):.3f} said {a.sum():.1f}')
    t=q[q.day<'2026-10']; z=q[q.day>'2026-10']; m=ft(t,['A']); m0=ft(t,['A'],False); ms=lambda p,z:round(((p-z.y)**2).mean(),4); O.append(f'Dec snow {ms(pp(m,z),z)} gust {ms(pp(m0,z),z)} now {ms(base(t,z),z)} said {pp(m,z).sum():.1f}/{z.y.sum()}')
    if r!='mountsnow':
        for l in(1,3,5): k=z.drop(columns=['x','snow','lo','e','avg']).merge(xr[(xr.resort==r)&(xr.lead==l)][['day','x']],on='day').merge(R[(R.resort==r)&(R.lead==l)][['day','snow']],on='day').merge(ax[(ax.resort==r)&(ax.lead==l)][['day','avg']],on='day').dropna(); k['e']=snow(k); O.append(f'  {l} ahead {len(k)} snow {ms(pp(m,k),k)} gust {ms(pp(m0,k),k)} now {ms(base(t,k),k)}')
    m=ft(q,['A']); O.append(f'fit k {m[0]:.3f} top {m[1]:.2f} snow {m[2]:.2f} mid {m[3]["A"]:.1f}'); return '\n'.join(O)
for o in Parallel(4)(delayed(go)(r) for r in('kirkwood','mammoth','heavenly','jacksonhole','crystal','mountsnow','palisades')): print(o)
