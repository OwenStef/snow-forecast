from loaf import *
B=pd.read_pickle('sr/fin.pkl'); L2=['Aurora Peak Quad','Barker','Chondola','Jordan Express','White Heat Quad','Spruce Peak Triple','White Cap Quad']
B['v']=np.where((B.lift=='Jordan Express')&(B.day>='2022-12-08'),'Jordan 8',np.where((B.lift=='Barker')&(B.day>='2023-11-12'),'Barker 6',B.lift)); A2=B.assign(lift=B.v); table(A2,['Jordan Express','Jordan 8','Barker','Barker 6'],'old and new lifts')
for a,b in(('Jordan Express','Jordan 8'),('Barker','Barker 6')):
    q=A2[A2.lift.isin([a,b])].reset_index(drop=True); n=(q.lift==b).astype(float).values; X=lambda k:np.c_[q.G/10] if not k else np.c_[q.G/10,n]; F=folds(q.wk.values); y=q.y.values; d=ll(y,cv(X(0),y,F))-ll(y,cv(X(1),y,F)); m=LR(C=3.).fit(X(1),y); print(b,'shift mph',round(-m.coef_[0][1]/m.coef_[0][0]*10,1),'helps',boot(d,q.wk.values))
f=lambda g:f'{int(g.y.sum())}/{len(g)}'; q=A2[A2.lift.isin(['Jordan Express','Jordan 8'])]; print(q.groupby(['lift',pd.cut(q.G,[0,20,30,35,40,45,70])]).apply(f).unstack().to_string())
# two-or-more by days ahead
S1=pd.read_pickle('sl/fin.pkl')
for nm,A in(('sugarloaf',S1),('sundayriver',B)):
    LL=['Timberline','Skyline','King Pine','Whiffletree','SuperQuad','Double Runner East'] if nm=='sugarloaf' else L2
    d=A[A.lift.isin(LL)].groupby('day').agg(n=('y','size'),h=('y','sum'),wk=('wk','first')).reset_index(); d=d[d.n>=3]; o=[]
    for l in range(6):
        q=d.merge(g[(g.resort==nm)&(g.lead==l)],on='day').dropna(subset=['gust']).reset_index(drop=True); y=(q.h>=2).astype(int).values; F=folds(q.wk.values); U=ll(y,np.array([y[F!=k].mean() for k in F])); p=cv(np.c_[q.gust/10],y,F); o.append((l,round(1-ll(y,p).sum()/U.sum(),2),boot(U-ll(y,p),q.wk.values)))
    print(nm,'2+ lifts by days ahead (skill, beats usual)',o)
