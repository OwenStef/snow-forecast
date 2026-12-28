from lead import *
M=pd.read_pickle('me/steady.pkl')[['resort','day','steady']]; g0=g[g.lead==0]
def est(nm):
    q=g0[g0.resort==nm].merge(M,on=['resort','day'],how='left'); q=q[q.day.str[5:7].isin(['11','12','01','02','03','04'])]; R=np.radians(q.d850); X=np.c_[np.ones(len(q)),q.gust,q.s925,q.s850,q.gust*np.sin(R),q.gust*np.cos(R)]; k=q.steady.notna().values; b=np.linalg.lstsq(X[k],q.steady[k],rcond=None)[0]; e=X@b; print(nm,'fit days',k.sum(),'r',round(np.corrcoef(e[k],q.steady[k])[0,1],3),'rmse',round(np.sqrt(np.mean((e[k]-q.steady[k])**2)),1)); q['est']=e; return q[['day','est','steady','d850','gust','s850','s925']]
S=pd.read_pickle('sl/A.pkl'); S=S[S.y.notna()]; S['wk']=pd.to_datetime(S.day).dt.strftime('%G%V'); N=pd.read_pickle('sr/A.pkl')
if __name__=='__main__':
    e=est('sundayriver'); L=['Aurora Peak Quad','Barker','Chondola','Jordan Express','White Heat Quad','Spruce Peak Triple','White Cap Quad']; tot={}
    for l in L:
        q=N[N.lift==l][['day','y','wk','win']].merge(e,on='day'); tr=q[q.win<2023]; te=q[(q.win==2023)&q.steady.notna()]; R=lambda x:np.radians(x.d850); f1=lambda G,x:np.c_[G/10]; f2=lambda G,x:np.c_[G/10,G/10*np.sin(R(x)),G/10*np.cos(R(x))]
        y=tr.y.values.astype(int); yt=te.y.values.astype(int); r=[l,len(tr),y.sum(),len(te),yt.sum()]; U=ll(yt,np.full(len(yt),y.mean())).sum()
        for f in(f1,f2):
            m=LR(C=3.).fit(f(tr.est,tr),y); p=m.predict_proba(f(te.steady,te))[:,1]; r+=[round(p.sum(),1),round(1-ll(yt,p).sum()/U,2)]
        m=LR(C=3.).fit(f1(te.steady,te),yt); r.append(round(-m.intercept_[0]/m.coef_[0][0]*10)); m=LR(C=3.).fit(f1(tr.est,tr),y); r.append(round(-m.intercept_[0]/m.coef_[0][0]*10)); print(r)
    print('cols: lift, train days, holds, test days, holds, said(gust), skill, said(gust+dir), skill, 50% point test winter, 50% point train')
