import glob,sys; from wfit import *
g=pd.concat([pd.read_pickle(f) for f in glob.glob('gfs/2*.pkl')]).drop_duplicates(['resort','day','lead']); 
for l in('850','700','925'): g['s'+l]=np.hypot(g['u'+l],g['v'+l]); g['d'+l]=np.degrees(np.arctan2(-g['u'+l],-g['v'+l]))%360
def feats(q,lev):
    G=q.gust/10; A=q['s'+lev]/10; R=np.radians(q['d'+lev]); return {'gust':np.c_[G],'speeds':np.c_[G,A],'gust+dir':np.c_[G,G*np.sin(R),G*np.cos(R)],'all+dir':np.c_[G,A,G*np.sin(R),G*np.cos(R)]}
def per(lab,L,lead,lev='850',nm=''):
    o=[]; 
    for l in L:
        q=lab[lab.lift==l].merge(g[(g.resort==nm)&(g.lead==lead)],on='day').dropna(subset=['gust']).reset_index(drop=True); y=q.y.values.astype(int); F=folds(q.wk.values); u=np.array([y[F!=f].mean() for f in F]); U=ll(y,u); r=dict(lead=lead,lift=l,held=y.sum(),n=len(y))
        for k,M in feats(q,lev).items(): 
            p=cv(M,y,F); e=ll(y,p); r[k]=round(1-e.sum()/U.sum(),2)
            if k=='gust+dir': r['beats']=boot(U-e,q.wk.values); r['said']=round(p.sum()); r['dir>gust']=boot(ll(y,cv(feats(q,lev)['gust'],y,F))-e,q.wk.values)
        o.append(r)
    return o
if __name__=='__main__':
    S=pd.read_pickle('sl/A.pkl'); S=S[S.y.notna()]; S['wk']=pd.to_datetime(S.day).dt.strftime('%G%V'); N=pd.read_pickle('sr/A.pkl')
    c=lambda x:x[[k for k in('day','lift','y','wk') if k in x]]
    J=[(c(S),['Timberline','Skyline','King Pine','Whiffletree','SuperQuad','Double Runner East'],l,'850','sugarloaf') for l in range(6)]+[(c(N),['Aurora Peak Quad','Barker','Chondola','Jordan Express','White Heat Quad','Spruce Peak Triple','White Cap Quad'],l,'850','sundayriver') for l in range(6)]
    R=Parallel(4)(delayed(per)(*j) for j in J); T=[pd.DataFrame(sum(R[:6],[])),pd.DataFrame(sum(R[6:],[]))]
    for t in T: print(t.sort_values(['lift','lead']).to_string(index=False))
