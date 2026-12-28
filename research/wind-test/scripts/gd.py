from sl2 import *
def test(A,L,nm,sp='sp',d='dir'):
    rng=np.random.default_rng(2); Z=[]
    for l in L:
        q=A[A.lift==l].dropna(subset=['gmean',sp,d]); y=q.y.values; g=q.wk.values; s=q[sp].values; r=np.radians(q[d].values); G=q.gmean.values
        Ms={'aloft':np.c_[s],'gust':np.c_[G],'gust+dir':np.c_[G,G*np.sin(r),G*np.cos(r)],'gust+aloft':np.c_[G,s],'gust+aloft+dir':np.c_[G,s,G*np.sin(r),G*np.cos(r)],'gust+temp':np.c_[G,q.t2]}
        e=pd.DataFrame({n:ll(y,cv(M,y,g)) for n,M in Ms.items()}); e['usual']=ll(y,np.array([y[g!=w].mean() for w in g])); e['wk']=g; e['lift']=l; Z.append(e)
    Z=pd.concat(Z); print(nm,Z.groupby('lift').sum(numeric_only=True).round(1).to_string()); W=Z.groupby('wk').sum(numeric_only=True); print('TOTAL',W.sum().round(1).to_dict())
    for c in W: 
        d_=(W.gust-W[c]).values; print('  ',c,'beats gust in',f'{(np.array([rng.choice(d_,len(d_)).sum() for _ in range(2000)])>0).mean():.0%}')
if __name__=='__main__':
    S=pd.read_pickle('sr/A.pkl'); test(S,['Aurora Peak Quad','Barker','Chondola','Jordan Express','White Heat Quad','Spruce Peak Triple','White Cap Quad','Little White Cap Quad','Locke Mountain Triple'],'Sunday River')
    a=A.rename(columns={'s850':'sp','d850':'dir'}); a['gmean']=a.gmean; test(a,L,'Sugarloaf')
