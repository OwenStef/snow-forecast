import pandas as pd,numpy as np,warnings; warnings.filterwarnings('ignore')
from sklearn.linear_model import RidgeCV
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.ensemble import HistGradientBoostingRegressor as H
from scipy.cluster.hierarchy import linkage,fcluster
T=pd.read_csv('terr.csv'); bad=T[abs(T.elev_m-T.rep_m)>60].id; T=T[~T.id.isin(bad)].reset_index(drop=True); PI=pd.read_csv('points.csv'); ix={i:k for k,i in enumerate(PI.id)}
S=pd.read_csv('/mnt/project-files/wind-test/stations.csv').drop_duplicates('id').set_index('id')
xy=np.c_[T.lat*69,T.lon*69*np.cos(np.radians(41))]; T['grp']=fcluster(linkage(xy,'single'),15,'distance'); print(len(T),'stations',T.grp.nunique(),'groups; dropped',list(bad))
def load(tag,src):
    d=pd.read_csv(f'/mnt/project-files/wind-test/table_{tag}.csv'); d=d[(d.lead==1)&d.id.isin(T.id)].copy()
    zu,zv=[np.load(f'w_{c}/ncep_gfs025_{src}.npz') for c in'uv']; t=zu['t']; o=np.argsort(t); t=t[o]; U,V=zu['v'][:,o],zv['v'][:,o]; r=[]
    for i,day in zip(d.id,d.day):
        a=int(pd.Timestamp(day+' 06:00',tz=S.tz.get(i,'America/Denver')).timestamp()); k=slice(np.searchsorted(t,a),np.searchsorted(t,a+43200)); u,v=U[ix[i],k],V[ix[i],k]; r.append((np.hypot(u,v).max(),np.degrees(np.arctan2(-u.mean(),-v.mean()))%360))
    d[['w7','dir']]=r; d=d.drop(columns=['exposed','region']).merge(T,on='id')
    for L in(1000,5000):
        M=d[[f'sx{L}_{k*10}' for k in range(36)]].values; j=np.rint(d.dir/10).astype(int).values; n=np.arange(len(d)); d[f'sh{L}']=np.mean([M[n,(j+q)%36] for q in(-2,-1,0,1,2)],0); d[f'rel{L}']=d[f'sh{L}']-M.mean(1); d[f'up{L}']=M[:,:].mean(1)
    d['fam']=d.net.str.split('_').str[-1].fillna('SNOTEL'); 
    for f in('DCP','RWIS','ASOS'): d['n_'+f]=(d.fam==f)*1.
    d['month']=pd.to_datetime(d.day).dt.month; return d
NET=['n_DCP','n_RWIS','n_ASOS']; TER=['tpi500','tpi1000','tpi2000','tpi5000','tpi10000','below1000','below5000','elev_m','slope','relief']; DIR=['sh1000','sh5000','rel1000','rel5000']
def lin(d,wind,ter):
    X=[d[w] for w in wind]+[d[n] for n in NET]+[d[n]*d.avg for n in NET]
    for q in ter: 
        z=(d[q]-MU[q])/SD[q]; X+=[z]+[z*d[w] for w in wind]
    return np.column_stack(X)
def fit_pred(kind,wind,ter,tr,te):
    if kind=='lin':
        m=make_pipeline(StandardScaler(),RidgeCV(np.logspace(1,5,9))).fit(lin(tr,wind,ter),tr.obs); return m.predict(lin(te,wind,ter))
    c=wind+NET+ter; m=H(loss='absolute_error',learning_rate=.05,max_iter=200,max_leaf_nodes=8,min_samples_leaf=200,l2_regularization=10,random_state=0).fit(tr[c],tr.obs-tr.avg); return te.avg+m.predict(te[c])
V={'A1 straight line':('lin',['avg'],[]),'B +700mb':('lin',['avg','w7'],[]),'C terrain, lin':('lin',['avg','w7'],TER),'D +direction, lin':('lin',['avg','w7'],TER+DIR),'B tree':('tree',['avg','w7'],[]),'C tree':('tree',['avg','w7'],TER),'D tree':('tree',['avg','w7'],TER+DIR),
 'C small lin (2 heights)':('lin',['avg','w7'],['tpi2000','tpi10000']),'C small, no 700':('lin',['avg'],['tpi2000','tpi10000'])}
def boot(d,a,b,n=1000):
    e=(abs(d[a]-d.obs)-abs(d[b]-d.obs)); g=e.groupby(d.grp).agg(['sum','size']).values; r=np.random.default_rng(0); k=r.integers(0,len(g),(n,len(g))); q=g[k].sum(1); q=q[:,0]/q[:,1]; return (q<0).mean()
def report(d,cols):
    R=[]
    for c in cols:
        e=d[c]-d.obs; x=d.exposed==True; b=d.obs>=45; R.append(dict(m=c,mae=abs(e).mean(),station_mae=abs(e).groupby(d.id).mean().mean(),bias=e.mean(),exp_mae=abs(e[x]).mean(),exp_bias=e[x].mean(),oth_mae=abs(e[~x]).mean(),big_mae=abs(e[b]).mean(),big_bias=e[b].mean(),beatsA1=boot(d,c,'A1 straight line'),beatsB=boot(d,c,'B +700mb')))
    print(pd.DataFrame(R).round(2).to_string(index=False)); print('n',len(d),'exposed',(d.exposed==True).sum(),'45+',(d.obs>=45).sum())
MU=T[TER].mean(); SD=T[TER].std()
if __name__=='__main__':
    d=load('winter','st'); MU=pd.concat([MU,d[DIR].mean()]); SD=pd.concat([SD,d[DIR].std()])
    gs=np.random.default_rng(1).permutation(d.grp.unique()); fold={g:i%10 for i,g in enumerate(gs)}; f=d.grp.map(fold)
    d['A0 as is']=d.avg
    for n,(k,w,t) in V.items():
        d[n]=0.
        for q in range(10): d.loc[f==q,n]=fit_pred(k,w,t,d[f!=q],d[f==q])
    # yardstick: own station's other weeks; ratio and offset
    wk=pd.to_datetime(d.day).dt.isocalendar().week.astype(int)%5; d['own past']=0.
    for i,g in d.groupby('id'):
        for q in range(5):
            tr=g[wk[g.index]!=q]; te=g[wk[g.index]==q]
            if len(tr)<20: d.loc[te.index,'own past']=te.avg; continue
            p=np.polyfit(tr.avg,tr.obs,1); d.loc[te.index,'own past']=np.polyval(p,te.avg)
    cols=['A0 as is']+list(V)+['own past']; report(d,cols); d.to_pickle('winter_cv.pkl')
    s=d.groupby('id').apply(lambda g:pd.Series(dict(bias=(g.avg-g.obs).mean(),ratio=g.obs.sum()/g.avg.sum(),**{t:g[t].iloc[0] for t in TER}))); print('correlation of station obs/forecast ratio with terrain'); print(s.corr('spearman')['ratio'].round(2).to_string())
