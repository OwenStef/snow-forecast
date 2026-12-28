from ne2 import *; from trans import est
MAP={'sugarloaf':{'Whiffletree SuperQuad':'Whiffletree'},'sundayriver':{'Aurora Peak Quad #12':'Aurora Peak Quad','Barker 6 #1':'Barker','Chondola #7':'Chondola','Spruce Peak Triple #8':'Spruce Peak Triple','White Cap Quad #9':'White Cap Quad','White Heat Quad #10':'White Heat Quad','Jordan 8 Lift #14':'Jordan 8'}}
g=pd.read_pickle('neg1.pkl'); Q=np.arange(0,25,3)
def fs(new,old,L):   # best shift for old records, by fit
    b=None
    for d in Q:
        t=pd.concat([new,old.assign(x=old.x-d)]); m=fit(t,L); s=ll(t.y.values,pr(m,t)).sum()
        if b is None or s<b[0]: b=(s,d,m)
    return b[1],b[2]
def one(r):
    o=pd.read_pickle('sl/A.pkl' if r=='sugarloaf' else 'sr/A.pkl'); o=o[o.y.notna()].drop(columns=[c for c in('gust','s850','s925','d850') if c in o]).merge(est(r)[['day','est']],on='day').rename(columns={'est':'x'}); o['y']=o.y.astype(int); o=o[o.x.notna()]
    if r=='sundayriver': o['lift']=o.lift.replace({'Jordan Express':'Jordan Express (old)'})
    q=g[g.resort==r].copy(); q['lift']=q.lift.replace(MAP[r]); out=[]
    da=lambda q,c=['x','x1','wk','dec']:(lambda d:d[d.k>=3].assign(y=lambda d:(d.n>=2).astype(int),lift='ANY'))(q.groupby('day').agg(n=('y','sum'),k=('y','size'),**{a:(a,'first') for a in c}).reset_index())
    h=q[~q.dec].groupby('lift').y.sum(); L=[l for l in sorted(set(o.lift)&set(h.index)) if h[l]>=8]
    if r=='sundayriver' and h.get('Jordan 8',0)>=8: L.append('Jordan 8')
    for LL,D,O in ((['ANY'],da(q),da(o,['x'])),(L,q[q.lift.isin(L)],o[o.lift.isin(L)])):
        t=D[~D.dec].reset_index(drop=True); z=D[D.dec&D.x1.notna()]; F=folds(t.wk.values); p,p0,u=[np.zeros(len(t)) for _ in range(3)]
        for f in np.unique(F): i=F!=f; _,m=fs(t[i],O,LL); p[~i]=pr(m,t[~i]); p0[~i]=pr(fit(t[i],LL),t[~i]); u[~i]=t.lift[~i].map(t[i].groupby('lift').y.mean())
        d,m=fs(t,O,LL); e=pr(m,z.assign(x=z.x1)); us=t.groupby('lift').y.mean(); y=t.y.values; print(r,LL[0],'shift',d,'k,top',np.round(m[:2],3),'brier with old',round(((p-y)**2).mean(),4),'new only',round(((p0-y)**2).mean(),4),'usual',round(((u-y)**2).mean(),4),'with old better',boot((p0-y)**2-(p-y)**2,t.wk.values))
        c=pd.cut(p,[0,.1,.2,.35,.5,.9]); print(pd.DataFrame(dict(p=p,y=y)).groupby(c).agg(n=('y','size'),said=('p','mean'),came=('y','mean')).round(2).T.to_string())
        for l in LL:
            i=(t.lift==l).values; j=(z.lift==l).values; w=z.y.values[j]; out.append(dict(lift=l,days=i.sum(),holds=y[i].sum(),said=round(p[i].sum(),1),beats=boot((u[i]-y[i])**2-(p[i]-y[i])**2,t.wk.values[i]),skill=round(1-((p[i]-y[i])**2).sum()/((u[i]-y[i])**2).sum(),3),decd=j.sum(),dech=w.sum(),decsaid=round(e[j].sum(),1),dec=round(((e[j]-w)**2).mean(),4) if j.any() else None,decu=round(((us[l]-w)**2).mean(),4) if j.any() else None,mid=round(m[2][l],1)))
    return r+'\n'+pd.DataFrame(out).to_string()
if __name__=='__main__':
    for r in Parallel(2)(delayed(one)(r) for r in MAP): print(r)
