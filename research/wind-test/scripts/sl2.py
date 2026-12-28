import pandas as pd,numpy as np,warnings; warnings.filterwarnings('ignore'); pd.set_option('display.width',250)
from sklearn.linear_model import LogisticRegression as LR
from sklearn.preprocessing import StandardScaler as SS
from sklearn.pipeline import make_pipeline as mp
A=pd.read_pickle('sl/A.pkl'); A=A[A.y.notna()].copy(); A['wk']=pd.to_datetime(A.day).dt.strftime('%G%V'); A['win']=(pd.to_datetime(A.day)>'2021-08').astype(int)
G=pd.read_pickle('geo.pkl'); print(G[G.iloc[:,0].astype(str).str.contains('ugarloaf',case=False)].iloc[:,:9].to_string()) if hasattr(G,'iloc') else print(type(G))
AZ={'Timberline':134,'Skyline':198,'SuperQuad':201,'King Pine':226,'Whiffletree':181,'Double Runner East':196}
def X(q,k,az):
    s=q[k].values; r=np.radians(q.d850.values); a=np.radians(az)
    sp=np.c_[s]; cr=np.c_[s*abs(np.sin(r-a)),s*abs(np.cos(r-a))]; cp=np.c_[s,s*np.sin(r),s*np.cos(r)]; cp2=np.c_[cp,s*np.sin(2*r),s*np.cos(2*r)]
    return {'speed':sp,'cross/along':cr,'compass':cp,'compass2':cp2,'speed+temp':np.c_[s,q.t2],'compass+temp':np.c_[cp,q.t2]}
def ll(y,p): p=np.clip(p,.005,.995); return -(y*np.log(p)+(1-y)*np.log(1-p))
def cv(M,y,g):
    p=np.zeros(len(y))
    for w in np.unique(g):
        t=g!=w; p[~t]=mp(SS(),LR(C=1.)).fit(M[t],y[t]).predict_proba(M[~t])[:,1]
    return p
rng=np.random.default_rng(1); L=['Timberline','Skyline','King Pine','Whiffletree','SuperQuad','Double Runner East']
if __name__=='__main__':
    print('skill vs usual rate by speed measure (summed)');
    for k in ['gust','gmean','s80','s925','s850']:
        T=B=0; o=[]
        for l in L:
            q=A[A.lift==l]; y=q.y.values; g=q.wk.values; p=cv(q[[k]].values,y,g); b=np.array([y[g!=w].mean() for w in g]); T+=ll(y,p).sum(); B+=ll(y,b).sum(); o.append(round(1-ll(y,p).sum()/ll(y,b).sum(),2))
        print(k,round(1-T/B,3),o)
    print('direction: log score per lift (lower better); share of week resamples beating speed only'); tot={}
    for l in L:
        q=A[A.lift==l]; y=q.y.values; g=q.wk.values; Ms=X(q,'s850',AZ[l]); P={n:ll(y,cv(M,y,g)) for n,M in Ms.items()}; out=[l]
        for n,e in P.items():
            d=pd.Series(P['speed']-e).groupby(g).sum().values; bs=np.array([rng.choice(d,len(d)).sum() for _ in range(1000)]); out.append(f'{n} {e.sum():.1f} ({(bs>0).mean():.0%})'); tot[n]=tot.get(n,0)+e.sum(); 
        print(' | '.join(out))
    print({k:round(v,1) for k,v in tot.items()})
    print('winter vs winter, skill over usual rate of the scored winter')
    for l in L:
        q=A[A.lift==l]; o=[]
        for n in('speed','compass'):
            for tr in(0,1):
                M=X(q,'s850',AZ[l])[n]; t=(q.win==tr).values; y=q.y.values
                p=mp(SS(),LR()).fit(M[t],y[t]).predict_proba(M[~t])[:,1]; o.append(f'{n} {"21>22" if tr==0 else "22>21"} {1-ll(y[~t],p).sum()/ll(y[~t],y[~t].mean()*np.ones((~t).sum())).sum():.2f} (held {int(y[~t].sum())}, expect {p.sum():.0f})')
        print(l,'; '.join(o))
    print('speed (mph at 5,000 ft) at which hold chance reaches 25/50/75%, by direction');
    for l in L:
        q=A[A.lift==l]; M=X(q,'s850',AZ[l]); m=mp(SS(),LR()).fit(M['compass'],q.y); s=np.arange(10,100); r=[]
        m0=mp(SS(),LR()).fit(M['speed'],q.y); p=m0.predict_proba(s[:,None])[:,1]; r.append('any '+'/'.join(str(s[np.argmax(p>=z)]) if p.max()>=z else '-' for z in(.25,.5,.75)))
        for n,d in(('SW',225),('W',270),('NW',315),('N',0)):
            a=np.radians(d); p=m.predict_proba(np.c_[s,s*np.sin(a),s*np.cos(a)])[:,1]; r.append(n+' '+'/'.join(str(s[np.argmax(p>=z)]) if p.max()>=z else '-' for z in(.25,.5,.75)))
        print(l,' ; '.join(r))
