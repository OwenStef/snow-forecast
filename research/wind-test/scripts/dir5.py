from wfit import *; import os
g=pd.read_pickle('neg1.pkl'); g=g[~g.dec]
for r in ('stowe','stratton','mountsnow','sugarloaf','sundayriver'):
    f=f'hz/{r}_2025.pkl'
    if not os.path.exists(f): print(r,'no wind yet'); continue
    h=pd.read_pickle(f); R=np.radians(h.d700); D=pd.DataFrame(dict(day=h.index.strftime('%Y-%m-%d'),u=h.s700*np.sin(R),v=h.s700*np.cos(R),s=h.s700)).groupby('day').mean().reset_index()
    q=g[g.resort==r]; n=q.groupby('lift').y.sum(); q=q[q.lift.isin(n[n>=8].index)].merge(D,on='day').reset_index(drop=True); y=q.y.values; I=dum(q.lift); G=q.x.values/10; m=np.hypot(q.u,q.v); un,vn=(q.u/m).values,(q.v/m).values; F=folds(q.wk.values); M=dict(usual=I,gust=np.c_[I,G],dir=np.c_[I,G,G*un,G*vn]); P={k:cv(X,y,F) for k,X in M.items()}; B={k:(p-y)**2 for k,p in P.items()}; w=q.wk.values
    b=LR(C=3.,max_iter=500).fit(M['dir'],y).coef_[0][-2:]; az=(np.degrees(np.arctan2(un,vn))%360); s=pd.cut(az,[0,45,90,135,180,225,270,315,360]); hi=G>=2
    print(r,y.sum(),'/',len(y),{k:round(v.mean(),4) for k,v in B.items()},'dir helps',boot(B['gust']-B['dir'],w),'worst from',round(np.degrees(np.arctan2(*b))%360),'| gust 20+ by wind from:',{str(k):f'{int(v["sum"])}/{int(v["size"])}' for k,v in pd.Series(y[hi]).groupby(s[hi]).agg(['sum','size']).iterrows() if v['size']>10})
