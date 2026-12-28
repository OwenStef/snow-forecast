from trans import *
e=est('sugarloaf'); D=pd.read_pickle('sl/D.pkl').reset_index(); D=D.rename(columns={D.columns[0]:'day'})
j=D.merge(e[['day','est']],on='day'); h=lambda q:np.c_[np.ones(len(q)),q.gmean,q.s925,q.s850,q.gmean*np.sin(np.radians(q.d850)),q.gmean*np.cos(np.radians(q.d850))]
b=np.linalg.lstsq(h(j),j.est,rcond=None)[0]; print('HRRR to site gust r',round(np.corrcoef(h(j)@b,j.est)[0,1],3),len(j)); D['est']=np.where(D.day.isin(e.day),D.day.map(e.set_index('day').est),h(D)@b)
A=S.merge(D[['day','est']],on='day').rename(columns={'est':'G'}); A=A[A.G.notna()].reset_index(drop=True); A['y']=A.y.astype(int); A.to_pickle('sl/fin.pkl')
print('days',A.day.nunique(),'est gust quantiles',A.drop_duplicates('day').G.quantile([.5,.75,.9,.97]).round(1).to_dict())
def table(A,L,name):
    r=[]
    for l in L:
        q=A[A.lift==l].reset_index(drop=True); y=q.y.values; F=folds(q.wk.values); f=lambda x:np.c_[x.G/10]; R=np.radians(q.d850.values); X2=np.c_[q.G/10,q.G/10*np.sin(R),q.G/10*np.cos(R)]
        U=ll(y,np.array([y[F!=k].mean() for k in F])); p=cv(f(q),y,F); E=ll(y,p); B=(np.array([y[F!=k].mean() for k in F])-y)**2-(p-y)**2; p2=cv(X2,y,F); m=LR(C=3.).fit(f(q),y); k=m.coef_[0][0]/10; mid=-m.intercept_[0]/m.coef_[0][0]*10
        r.append(dict(lift=l,held=y.sum(),n=len(y),skill=round(1-E.sum()/U.sum(),2),beats=boot(U-E,q.wk.values),brier_beats=boot(B,q.wk.values),said=round(p.sum(),1),dir=round(1-ll(y,p2).sum()/U.sum(),2),dir_beats=boot(E-ll(y,p2),q.wk.values),mid=round(mid,1),k=round(k,3)))
    print(name); print(pd.DataFrame(r).to_string(index=False)); 
def shared(A,L):  # one slope, own midpoints, 2+ lifts too
    q=A[A.lift.isin(L)].reset_index(drop=True); I=dum(q.lift); y=q.y.values; F=folds(q.wk.values); X=np.c_[I,q.G/10]; p=cv(X,y,F); p1=np.zeros(len(y))
    for l in L:
        i=(q.lift==l).values; p1[i]=cv(np.c_[q.G[i]/10],y[i],folds(q.wk.values[i]))
    print('one shared slope vs own slopes: log score',ll(y,p).sum().round(1),ll(y,p1).sum().round(1)); m=LR(C=3.).fit(X,y); k=m.coef_[0][-1]/10; print('k',round(k,3),{l:round(-(m.intercept_[0]+m.coef_[0][i])/k,1) for i,l in enumerate(sorted(L))})
    b=pd.cut(p,[0,.05,.1,.3,.5,.7,1]); print(pd.DataFrame(dict(p=p,y=y)).groupby(b).agg(n=('y','size'),held=('y','sum'),said=('p','mean')).round(2).T.to_string())
def two(A,main,hold2=2):
    d=A.groupby('day').agg(n=('y','size'),h=('y','sum'),G=('G','first'),wk=('wk','first')).reset_index(); d=d[d.n>=3]; y=(d.h>=2).astype(int).values; F=folds(d.wk.values); U=ll(y,np.array([y[F!=k].mean() for k in F])); p=cv(np.c_[d.G/10],y,F); m=LR(C=3.).fit(np.c_[d.G/10],y); k=m.coef_[0][0]/10
    print('two or more lifts',y.sum(),'/',len(y),'skill',round(1-ll(y,p).sum()/U.sum(),2),'beats',boot(U-ll(y,p),d.wk.values),'said',p.sum().round(1),'mid',round(-m.intercept_[0]/m.coef_[0][0]*10,1),'k',round(k,3)); b=pd.cut(p,[0,.1,.3,.5,.7,1]); print(pd.DataFrame(dict(p=p,y=y)).groupby(b).agg(n=('y','size'),held=('y','sum'),said=('p','mean')).round(2).T.to_string())
if __name__=='__main__':
    L=['Timberline','Skyline','King Pine','Whiffletree','SuperQuad','Double Runner East']; table(A,L,'Sugarloaf'); shared(A,L); two(A,L)
    e2=est('sundayriver'); e2['G']=e2.steady.fillna(e2.est); B=N.drop(columns=[c for c in('d850','s850','s925','gust') if c in N]).merge(e2[['day','G','d850']],on='day').dropna(subset=['G']).reset_index(drop=True); B.to_pickle('sr/fin.pkl'); L2=['Aurora Peak Quad','Barker','Chondola','Jordan Express','White Heat Quad','Spruce Peak Triple','White Cap Quad']; table(B,L2,'Sunday River'); shared(B,L2); two(B,L2)
