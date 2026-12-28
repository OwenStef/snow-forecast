from ne1 import *
def ahead(l=1):   # the 12Z runs of the day l days before
    out={}
    for f in sorted(glob.glob('neg/*_run.npz')):
        m=f.split('/')[-1][:-8]; z=np.load(f); c=np.r_[0,np.cumsum(z['n'])]
        for i,k in enumerate(z['keys']):
            t=z['t'][c[i]:c[i+1]]; v=z['v'][:,c[i]:c[i+1]]
            if len(t)<10: continue
            if m in f3.SH: t=t+(t[1]-t[0])
            d=str((pd.Timestamp(str(k))+pd.Timedelta(days=l)).date())
            for tz,g in P.groupby('tz'):
                w=int(pd.Timestamp(d+' 06:00',tz=tz).timestamp())+3600*np.arange(1,13); h=f3.hourly(t,v[g.index.values],w)
                for r,q in zip(g.resort,h):
                    if np.isfinite(q).sum()>=10: out.setdefault((r,d),{})[m]=np.nanmean(q)
    s=pd.Series({k:np.mean(list(v.values())) for k,v in out.items() if len(v)>=5}); s.index.names=['resort','day']; return s.rename('x1').reset_index()
def shared(t,L,G):
    y=t.y.values; p,u=np.zeros(len(t)),np.zeros(len(t))
    for f in np.unique(G): i=G!=f; p[~i]=pr(fit(t[i],L),t[~i]); u[~i]=t.lift[~i].map(t[i].groupby('lift').y.mean())
    return p,u
if __name__=='__main__':
    g=pd.read_pickle('neg.pkl').merge(ahead(),on=['resort','day'],how='left'); print('Dec day-ahead vs same day r',round(g[g.x1.notna()].drop_duplicates(['resort','day'])[['x','x1']].corr().iloc[0,1],3),g.x1.notna().sum()); g.to_pickle('neg1.pkl'); O=[]
    for r in ('sugarloaf','stowe','stratton','mountsnow','sundayriver','attitash','okemo','sugarbush'):
        q=g[g.resort==r]; d=q.groupby('day').agg(n=('y','sum'),k=('y','size'),x=('x','first'),x1=('x1','first'),wk=('wk','first'),dec=('dec','first')).reset_index(); d=d[d.k>=3]; d['y']=(d.n>=2).astype(int); d['lift']='ANY'
        h=q[~q.dec].groupby('lift').y.sum(); L=sorted(h[h>=15].index)
        for LL,D in ((['ANY'],d),(L,q[q.lift.isin(L)])):
            if not LL: continue
            t=D[~D.dec].reset_index(drop=True); z=D[D.dec&D.x1.notna()]; p,u=shared(t,LL,folds(t.wk.values)); m=fit(t,LL); e=pr(m,z.assign(x=z.x1)) if len(z) else np.array([]); us=t.groupby('lift').y.mean()
            for l in LL:
                i=(t.lift==l).values; y=t.y.values[i]; j=(z.lift==l).values; w=z.y.values[j]
                O.append(dict(resort=r,lift=l,days=i.sum(),holds=y.sum(),said=round(p[i].sum(),1),beats=boot((u[i]-y)**2-(p[i]-y)**2,t.wk.values[i]),skill=round(1-((p[i]-y)**2).sum()/((u[i]-y)**2).sum(),3),decd=j.sum(),dech=w.sum(),decsaid=round(e[j].sum(),1),dec=round(((e[j]-w)**2).mean(),4) if j.any() else None,decu=round(((us[l]-w)**2).mean(),4) if j.any() else None,k=round(m[0],3),top=round(m[1],3),mid=round(m[2][l],1)))
    print(pd.DataFrame(O).to_string())
