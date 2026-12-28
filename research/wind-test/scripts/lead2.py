from lead import *
# all lifts of one resort together: own level per lift, shared or own slopes
def run(lab,lev,nm,lead):
    q=lab.merge(g[(g.resort==nm)&(g.lead==lead)],on='day').dropna(subset=['gust']).reset_index(drop=True); y=q.y.values.astype(int); F=folds(q.wk.values); I=dum(q.lift); G=(q.gust/10).values; A=(q['s'+lev]/10).values; R=np.radians(q['d'+lev].values); D=np.c_[G*np.sin(R),G*np.cos(R)]
    own=lambda V:np.concatenate([I*V[:,[j]] for j in range(V.shape[1])],1)*.7
    Ms={'usual':I,'gust':np.c_[I,G,own(G[:,None])],'gust+dir shared':np.c_[I,G,own(G[:,None]),D],'gust+dir own':np.c_[I,G,own(G[:,None]),D,own(D)],'speeds':np.c_[I,G,A,own(np.c_[G,A])],'speeds+dir own':np.c_[I,G,A,D,own(np.c_[G,A,D])]}
    P={k:cv(M,y,F) for k,M in Ms.items()}; E={k:ll(y,p) for k,p in P.items()}; w=q.wk.values; r=dict(resort=nm,lead=lead,held=y.sum(),n=len(y)); 
    for k in Ms:
        if k!='usual': r[k]=f"{1-E[k].sum()/E['usual'].sum():.3f}"+('' if k=='gust' else f" ({boot(E['gust']-E[k],w):.0%})")
    r['own>speeds']=f"{boot(E['speeds']-E['speeds+dir own'],w):.0%}"; return r
if __name__=='__main__':
    S=pd.read_pickle('sl/A.pkl'); S=S[S.y.notna()]; S['wk']=pd.to_datetime(S.day).dt.strftime('%G%V'); N=pd.read_pickle('sr/A.pkl'); c=lambda x,k:x[x.lift.isin(k)][['day','lift','y','wk']]
    J=[(c(S,['Timberline','Skyline','King Pine','Whiffletree','SuperQuad','Double Runner East']),'850','sugarloaf',l) for l in range(6)]+[(c(N,['Aurora Peak Quad','Barker','Chondola','Jordan Express','White Heat Quad','Spruce Peak Triple','White Cap Quad']),'850','sundayriver',l) for l in range(6)]
    print(pd.DataFrame(Parallel(4)(delayed(run)(*j) for j in J)).to_string(index=False))
