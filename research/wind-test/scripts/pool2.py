# one steepness and ceiling for all eastern mountains, against each mountain's own (holds on 15-minute records)
from ne2 import *
g=pd.read_pickle('neg1.pkl'); R=['sugarloaf','stowe','stratton','mountsnow','sundayriver','attitash','okemo','sugarbush','wildcat']; g=g[g.resort.isin(R)]; h=g[~g.dec].groupby(['resort','lift']).y.sum()
A=g.groupby(['resort','day']).agg(n=('y','sum'),k=('y','size'),x=('x','first'),x1=('x1','first'),wk=('wk','first'),dec=('dec','first')).reset_index(); A=A[A.k>=3]; A['y']=(A.n>=2).astype(int); A['lift']=A.resort
B=g[[h.get((r,l),0)>=8 for r,l in zip(g.resort,g.lift)]].copy(); B['lift']=B.resort+'|'+B.lift
for nm,D in (('any',A),('lifts',B)):
    t=D[~D.dec].reset_index(drop=True); L=sorted(t.lift.unique()); F=folds(t.wk.values); y=t.y.values; p,_=shared(t,L,F); s=np.zeros(len(t))
    u=np.zeros(len(t))
    for r in R:
        i=(t.resort==r).values
        if not i.any(): continue
        q=t[i].reset_index(drop=True); s[i],u[i]=shared(q,sorted(q.lift.unique()),F[i])
    m=fit(t,L); z=D[D.dec&D.x1.notna()&D.lift.isin(L)]; e=pr(m,z.assign(x=z.x1)); us=z.lift.map(t.groupby('lift').y.mean()).values
    print(nm,'k,top',np.round(m[:2],3),'brier pooled',round(((p-y)**2).mean(),4),'own',round(((s-y)**2).mean(),4),'usual',round(((u-y)**2).mean(),4),'pooled better',boot((s-y)**2-(p-y)**2,t.wk.values),'| Dec pooled',round(((e-z.y)**2).mean(),4),'usual',round(((us-z.y)**2).mean(),4),'said',round(e.sum(),1),'seen',z.y.sum())
    O=[]
    for l in L:
        i=(t.lift==l).values; j=(z.lift==l).values
        O.append(dict(l=l,n=i.sum(),holds=y[i].sum(),said=round(p[i].sum(),1),beats=boot((u[i]-y[i])**2-(p[i]-y[i])**2,t.wk.values[i]),pool_better=boot((s[i]-y[i])**2-(p[i]-y[i])**2,t.wk.values[i]),decd=j.sum(),dech=z.y.values[j].sum(),decsaid=round(e[j].sum(),1),dec=round(((e[j]-z.y.values[j])**2).mean(),4) if j.any() else None,decu=round(((us[j]-z.y.values[j])**2).mean(),4) if j.any() else None,mid=round(m[2][l],1)))
    print(pd.DataFrame(O).to_string())
