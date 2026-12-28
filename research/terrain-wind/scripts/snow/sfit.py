import pandas as pd,numpy as np,sys
from scipy.spatial import cKDTree
p=pd.read_csv('points.csv'); T=pd.read_csv('sterr.csv').set_index('id').loc[p.id].reset_index(); T['fcelev']=T.fc_elev
KX=111.2*np.cos(np.radians(42)); XY=np.c_[p.lat*111.2,p.lon*KX]; EL=p.elev.values
d=pd.read_parquet('out/sb.parquet'); d=d[d.nm>=8]; d['day']=d.start.dt.floor('D'); d['win']=np.where(d.start<'2025-07',0,1); d['mo']=d.start.dt.strftime('%y-%m')
TER=['tpi1000','tpi2000','tpi5000','tpi10000','elev_m','slope','relief','dz','upw']
def boot(e,day,n=1000):
    u,i=np.unique(day,return_inverse=True); a=np.bincount(i,e); r=np.random.default_rng(0).integers(0,len(u),(n,len(u))); return a[r].sum(1)
def logratio(tr,F,O,n0=0): g=tr.groupby('i')[[F,O]].sum(); return g
def stfac(g,m1,n0): return (g.iloc[:,1]+n0*m1)/(g.iloc[:,0]+n0)
def neighbours(f,k_from,far,L,HZ):
    D=np.hypot(XY[:,None,0]-XY[k_from][None,:,0],XY[:,None,1]-XY[k_from][None,:,1]); W=np.exp(-D/L-np.abs(EL[:,None]-EL[k_from][None])/HZ)*(D>far); return (W@np.log(f)+0*W.sum(1))/(W.sum(1)+.05)
def fit(tr,O,F):
    """everything learned from tr only; returns per-station factors for each candidate"""
    g=tr.groupby('i')[[F,O]].sum(); g=g[g[F]>50]; k=g.index.values; tot=g[O].sum()/g[F].sum()
    grid=np.arange(.8,1.5,.01); r=tr.sample(min(len(tr),80000),random_state=0); s1=grid[np.argmin([abs(r[F]*c-r[O]).mean() for c in grid])]   # the single factor with the lowest miss
    raw=((g[O]+60*tot)/(g[F]+60)/tot).clip(.4,2.5)                    # how each station differs from the West as a whole
    out={'S0':np.ones(len(p)),'S1':np.full(len(p),s1)}; a=np.ones(len(p)); a[k]=raw.values; best={}
    wk=(tr.start.dt.isocalendar().week.astype(int)//2)%2
    def score(fac,x): return abs(x[F]*fac[x.i.values]-x[O]).mean()
    # strength of the correction, picked by training on half the weeks and scoring the others
    h=[tr[wk==q].groupby('i')[[F,O]].sum() for q in(0,1)]; H=[((x[O]+60*tot)/(x[F]+60)/tot).clip(.4,2.5) for x in h]; res=[]
    for pw in(0,.25,.5,.75,1):
        for c in(1,s1,tot**.5,tot):
            v=[]
            for q in(0,1): z=np.ones(len(p)); z[H[q].index]=H[q].values; v.append(score(c*z**pw,tr[wk!=q]))
            res.append((np.mean(v),pw,c))
    _,pw,c=min(res); best['S2']=(pw,round(float(c),2)); out['S2 own']=c*a**pw; res=[]
    for far,nm in((16.,'S3 borrowed far'),(2.,'S3 borrowed near')):
        res=[]
        for L in(15,30,60):
            for HZ in(200,500,1500):
                z=np.exp(neighbours(raw.values,k,far,L,HZ))
                for pw in(0,.5,.75,1):
                    for c in(1,s1,tot**.5,tot): res.append((score(c*z**pw,tr),L,HZ,pw,c))
        _,L,HZ,pw,c=min(res); best[nm]=(L,HZ,pw,round(float(c),2)); out[nm]=c*np.exp(neighbours(raw.values,k,far,L,HZ))**pw
    # terrain on top of the borrowed factor: ridge on what is left over, stations within 16 km of the scored one left out by blocks
    from sklearn.cluster import KMeans
    X=(T[TER]-T[TER].mean())/T[TER].std(); X=X.fillna(0).clip(-4,4).values; bl=KMeans(60,n_init=2,random_state=0).fit_predict(XY)%6; res=[]
    zf=np.exp(neighbours(raw.values,k,16.,L,HZ)); y=np.log(raw.values)-np.log(zf[k]); bs={}
    for lam in(3,30,300,3000):
        z=np.zeros(len(p))
        for q in range(6): t=bl[k]!=q; A=X[k][t]; z[bl==q]=X[bl==q]@np.linalg.solve(A.T@A+lam*np.eye(X.shape[1]),A.T@y[t])
        res.append((score(out['S3 borrowed far']*np.exp(z*.75),tr),lam)); bs[lam]=out['S3 borrowed far']*np.exp(z*.75)
    _,lam=min(res); best['S4']=lam; out['S4 far + terrain']=bs[lam]; out['_y']=(k,np.log(raw.values)); return out,best
def table(te,out,O,F):
    y=te[O].values; f=te[F].values; dy=te.day.values; base=f*out['S1'][te.i.values]; R=[]; b=abs(base-y); st=(y>=12.7)|(f>=12.7)
    for n,c in out.items():
        if n[0]=='_': continue
        x=f*c[te.i.values]; a=abs(x-y); q=boot(a-b,dy)/b.sum()*100; m=pd.Series(a).groupby(te.mo.values).mean()/pd.Series(b).groupby(te.mo.values).mean()-1
        R.append(dict(m=n,miss=a.mean(),pct=(a.mean()/b.mean()-1)*100,lo=np.quantile(q,.025),hi=np.quantile(q,.975),storm=a[st].mean(),storm_pct=(a[st].mean()/b[st].mean()-1)*100,months=f'{(m<0).sum()}/{len(m)}',bias=(x.sum()/y.sum()-1)*100,storm_bias=(x[st].sum()/y[st].sum()-1)*100,med_station=np.median([0])))
    return pd.DataFrame(R).drop(columns='med_station').round(2)
if __name__=='__main__':
    mode=sys.argv[1]
    for O,F in(('water','fw'),('swe','fs')):
        x=d[d[O].notna()&d[F].notna()]; a=x[x.win==0]; b=x[x.win==1]
        if mode=='build':   # winter 1 only: fit on the odd weeks, look at the even ones
            wk=a.start.dt.isocalendar().week.astype(int)%2; o,be=fit(a[wk==1],O,F); print(O,be); print(table(a[wk==0],o,O,F).to_string(index=False))
            k,yy=o['_y']; c=pd.Series({t:np.corrcoef(T[t].fillna(0).values[k],yy)[0,1] for t in TER}); print('spread of station factors (sd of log)',yy.std().round(3)); print(c.round(2).to_dict())
        else: o,be=fit(a,O,F); print(O,'fit 24-25, scored 25-26',be); print(table(b,o,O,F).to_string(index=False)); np.savez(f'out/fac_{O}.npz',**{q:v for q,v in o.items() if q[0]!='_'})
