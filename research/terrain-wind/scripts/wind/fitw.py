import pandas as pd,numpy as np,sys,warnings; warnings.filterwarnings('ignore')
from sklearn.cluster import KMeans
from sklearn.ensemble import HistGradientBoostingRegressor as H
from scipy.spatial import cKDTree
T=pd.read_csv('big/terr.csv'); T['fam']=T.net.str.split('_').str[1]
KX=69*np.cos(np.radians(41.5)); XY=np.c_[T.lat*69,T.lon*KX]; pos={i:k for k,i in enumerate(T.id)}
T['grp']=KMeans(120,n_init=3,random_state=0).fit_predict(XY); f=np.random.default_rng(1).permutation(120)%5; T['fold']=f[T.grp]
SXN=np.stack([T[[f'sx{L}_{k*10}' for k in range(36)]].values for L in(1000,5000)],-1)
A=pd.read_csv('/mnt/project-files/wind-test/cand.csv') if 0 else None
def load(tag):
    d=pd.read_parquet(f'big/table_{tag}.parquet'); k=d.id.map(pos).values; j=np.rint(d.dir/10).astype(int).values
    c=['fold','grp','fam','elev_m','slope','relief','tpi500','tpi1000','tpi2000','tpi5000','tpi10000','below1000','below5000']; d=pd.concat([d.reset_index(drop=True),T[c].iloc[k].reset_index(drop=True)],axis=1); d['k']=k
    for q,L in enumerate((1000,5000)):
        m=SXN[...,q]; d[f'sh{L}']=np.mean([m[k,(j+z)%36] for z in(-2,-1,0,1,2)],0); d[f'rel{L}']=d[f'sh{L}']-m[k].mean(1)
    for n in('DCP','RWIS','ASOS'): d['n_'+n]=(d.fam==n)*1.
    return d
NET=['n_DCP','n_RWIS','n_ASOS']; TER=['tpi500','tpi1000','tpi2000','tpi5000','tpi10000','below1000','below5000','elev_m','slope','relief']; DIR=['sh1000','sh5000','rel1000','rel5000']
def design(d,wind,ter,mu,sd):
    X=[d[n].values for n in NET]+[d[n].values*d.avg.values for n in NET]+[d[w].values for w in wind[1:]]
    for q in ter:
        z=((d[q]-mu[q])/sd[q]).clip(-4,4).values; X+=[z]+[z*d[w].values for w in wind]
    return np.column_stack(X)
def ridge(X,y,lam=300.):
    s=X.std(0)+1e-9; Z=X/s; return np.linalg.solve(Z.T@Z+lam*np.eye(Z.shape[1]),Z.T@y)/s
def tree(tr,te,c):
    m=H(loss='absolute_error',learning_rate=.08,max_iter=150,max_leaf_nodes=12,min_samples_leaf=800,l2_regularization=10,random_state=0).fit(tr[c],tr.obs-tr.avg); return te.avg.values+m.predict(te[c])
CAND={'A1':('lin',['avg'],[]),'B lin':('lin',['avg','w7'],[]),'C lin':('lin',['avg','w7'],TER),'D lin':('lin',['avg','w7'],TER+DIR),'A1 tree':('tree',['avg'],[]),'B tree':('tree',['avg','w7'],[]),'C tree':('tree',['avg','w7'],TER),'D tree':('tree',['avg','w7'],TER+DIR)}
def fp(kind,wind,ter,tr,te):
    if kind=='lin':
        mu,sd=tr[TER+DIR].mean(),tr[TER+DIR].std(); return design(te,wind,ter,mu,sd)@ridge(design(tr,wind,ter,mu,sd),tr.obs.values)
    return tree(tr,te,wind+NET+ter)
def near(tr_k,te_k,mi):  # training stations with no test station within mi
    t=cKDTree(XY[te_k]); d,_=t.query(XY[tr_k]); return tr_k[d>mi]
def borrow(tr,te,base_tr,base_te,mi,L=25.,HZ=300.,TS=60.,n0=2.):
    # station-mean miss of the base forecast as a ratio, borrowed with weights that fall with distance, height and difference in ridge position
    g=pd.DataFrame(dict(k=tr.k.values,o=tr.obs.values,b=base_tr)).groupby('k').sum(); r=np.log(g.o/g.b); K=g.index.values; te_k=np.unique(te.k); F={}
    D=np.hypot(XY[te_k][:,None,0]-XY[K][None,:,0],XY[te_k][:,None,1]-XY[K][None,:,1]); e=T.elev_m.values; p=T.tpi2000.values
    W=np.exp(-D/L-np.abs(e[te_k][:,None]-e[K][None])/HZ-np.abs(p[te_k][:,None]-p[K][None])/TS)*(D>mi); c=(W@r.values)/(W.sum(1)+n0*np.exp(-2)); return base_te*np.exp(pd.Series(c,index=te_k).loc[te.k].values)
def boot(d,a,b,n=1000):
    e=(abs(d[a]-d.obs)-abs(d[b]-d.obs)).groupby(d.grp).agg(['sum','size']).values; k=np.random.default_rng(0).integers(0,len(e),(n,len(e))); q=e[k].sum(1); return ((q[:,0]/q[:,1])<0).mean()
SKI=None
def report(d,cols,base='A1'):
    import json; exp=(d.tpi2000>50)&(d.tpi500>10); ridge_=(d.tpi2000>100)&(d.tpi500>25); big=d.obs>=45; R=[]
    for c in cols:
        e=d[c]-d.obs; a=e.abs(); R.append(dict(m=c,mae=a.mean(),bias=e.mean(),exp=a[exp].mean(),exp_b=e[exp].mean(),ridge=a[ridge_].mean(),ridge_b=e[ridge_].mean(),oth=a[~exp].mean(),big=a[big].mean(),big_b=e[big].mean(),hit45=((d[c]>=45)&big).sum(),fa45=((d[c]>=45)&~big).sum(),vsA1=boot(d,c,'A1'),vsB=boot(d,c,'B lin') if 'B lin' in d else 0))
    print(pd.DataFrame(R).round(2).to_string(index=False)); print('n',len(d),'st',d.id.nunique(),'| exposed',exp.sum(),d.id[exp].nunique(),'| ridge',ridge_.sum(),d.id[ridge_].nunique(),'| 45+',big.sum())
def cv(d,qs=range(5)):
    d['A0']=d.avg
    for c in list(CAND)+['E far','E near','F far','F near']: d[c]=np.nan
    for q in qs:
        te=d.fold==q; tek=np.unique(d.k[te]); trk=near(np.unique(d.k[~te]),tek,15); tr=d[(~te)&d.k.isin(trk)]; tt=d[te]
        for n,(a,w,t) in CAND.items(): d.loc[te,n]=fp(a,w,t,tr,tt)
        mu,sd=tr[TER+DIR].mean(),tr[TER+DIR].std()
        # borrowed correction: base is A1, or the terrain tree; every station (own fold too) can lend except itself
        b=ridge(design(tr,['avg'],[],mu,sd),tr.obs.values); al=design(d,['avg'],[],mu,sd)@b; d.loc[te,'E far']=borrow(d,tt,al,al[te.values],15); d.loc[te,'E near']=borrow(d,tt,al,al[te.values],1)
        c=['avg','w7']+NET+TER; m=H(loss='absolute_error',learning_rate=.08,max_iter=150,max_leaf_nodes=12,min_samples_leaf=800,l2_regularization=10,random_state=0).fit(tr[c],tr.obs-tr.avg); al=np.maximum(d.avg.values+m.predict(d[c]),1); d.loc[te,'F far']=borrow(d,tt,al,al[te.values],15); d.loc[te,'F near']=borrow(d,tt,al,al[te.values],1)
        print('fold',q,flush=True)
    wk=pd.to_datetime(d.day).dt.isocalendar().week.astype(int).values%4; s=pd.DataFrame(dict(k=d.k,w=wk,o=d.obs,a=d.avg,n=1,oa=d.obs*d.avg,aa=d.avg**2)); g=s.groupby('k').transform('sum'); gw=s.groupby(['k','w']).transform('sum'); S={c:g[c]-(gw[c] if c in gw else 0) for c in('o','a','n','oa','aa')}
    n=S['n']+1e-9; mx,my=S['a']/n,S['o']/n; v=S['aa']/n-mx**2; b=((S['oa']/n-mx*my)*n+15*v*(my/mx))/(v*(n+15)+1e-9); d['own past']=np.where(n>=20,my+b*(d.avg-mx),d.avg); return d
def part(a):
    d=load(a[0]); d=cv(d,[a[1]]); return d,(d.fold==a[1]).values,a[1]
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as PP
    tag=sys.argv[1]; C=list(CAND)+['E far','E near','F far','F near']
    with PP(4) as ex: r=list(ex.map(part,[(tag,q) for q in range(5)]))
    d=r[0][0]; 
    for x,te,_ in r:
        for c in C: d.loc[te,c]=x.loc[te,c]
    d.to_pickle(f'big/cv_{tag}.pkl'); report(d,['A0']+C+['own past'])
