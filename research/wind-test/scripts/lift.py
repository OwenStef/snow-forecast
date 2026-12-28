import pandas as pd,numpy as np,warnings; warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression; from sklearn.metrics import roc_auc_score as auc
g=pd.read_parquet('lab.parquet'); g['day']=g.day.dt.strftime('%Y-%m-%d'); NAMED=['palisades','mammoth','crystal','deervalley','junemountain']
s=g[g.insvc|g.wind|(g.h>0)]; s=s.assign(hd=s.h>0); d=s.groupby(['resort','day']).agg(lifts=('lift','size'),ran=('open','sum'),wind=('wind','sum'),hold=('hd','sum')).reset_index()
d['n']=np.where(d.resort.isin(NAMED),d.wind,d.hold); d['y']=(d.n>=2).astype(int); f=pd.read_csv('feat.csv'); d=d.merge(f,on=['resort','day']); d=d[(d.lifts>=3)&d.avg.notna()&d.w700.notna()]
d['wk']=pd.to_datetime(d.day).dt.strftime('%G-%V'); d['live']=d.day>'2026-11'; d.to_csv('liftdays.csv',index=False)
def fit(a,cols): 
    m,sd=a[cols].mean(),a[cols].std().replace(0,1); L=LogisticRegression(C=.3).fit((a[cols]-m)/sd,a.y); return lambda b:L.predict_proba((b[cols]-m)/sd)[:,1]
def cv(a,cols):
    p=pd.Series(np.nan,a.index)
    for w,i in a.groupby('wk').groups.items():
        tr=a.drop(i)
        if tr.y.sum()>=3: p[i]=fit(tr,cols)(a.loc[i])
    return p
SETS={'avg':['avg'],'nws':['nws'],'w700':['w700'],'avg+w700':['avg','w700'],'avg+dir':['avg','u','v'],'w700+dir':['w700','u','v'],'avg+w700+dir':['avg','w700','u','v']}
def csi(y,p):   # best single cutoff
    c=np.unique(p); b=max(((p>=t)[y==1].sum()/max(1,((p>=t)|(y==1)).sum()),t) for t in c); return b[1]
if __name__=='__main__':
    print('resort      days hold | AUC, weeks left out: '+' '.join(f'{k:>12s}' for k in SETS))
    for r in NAMED+sorted(set(d.resort)-set(NAMED)):
        a=d[(d.resort==r)&~d.live&d.nws.notna()]
        if a.y.sum()<5: print(f'{r:14s}{len(a):4d}{a.y.sum():4d}  too few'); continue
        o=[]
        for k,c in SETS.items():
            q=cv(a,c); z=q.notna(); o.append(auc(a.y[z],q[z]) if len(c)>1 else auc(a.y,a[c[0]]))
        print(f'{r:14s}{len(a):4d}{a.y.sum():4d}{"":22s}'+' '.join(f'{x:12.2f}' for x in o))
    print('\n55 mph rule today vs best cutoff (tuned winter, weeks left out), then December 2026 untouched')
    for r in NAMED+['heavenly','kirkwood','snowbird','parkcity','jacksonhole','bigsky','northstar']:
        a=d[(d.resort==r)&~d.live&d.nws.notna()]; b=d[(d.resort==r)&d.live&d.nws.notna()]
        if a.y.sum()<5: continue
        def sc(y,h): return f'{int((h&(y==1)).sum())}/{int(y.sum())} fa {int((h&(y==0)).sum())}'
        o=[f'{r:12s} now55: {sc(a.y,a.avg>=55)} | Dec {sc(b.y,b.avg>=55)}']
        for k in('avg','nws','w700'):
            H=pd.Series(False,a.index)
            for w,i in a.groupby('wk').groups.items(): tr=a.drop(i); H[i]=a.loc[i,k]>=csi(tr.y.values,tr[k].values)
            t=csi(a.y.values,a[k].values); o.append(f'{k}>={t:.0f}: {sc(a.y,H)} | Dec {sc(b.y,b[k]>=t)}')
        for k in('avg+w700+dir','w700+dir'):
            c=SETS[k]; H=pd.Series(False,a.index)
            for w,i in a.groupby('wk').groups.items(): tr=a.drop(i); F=fit(tr,c); H[i]=F(a.loc[i])>=csi(tr.y.values,F(tr))
            F=fit(a,c); t=csi(a.y.values,F(a)); o.append(f'{k}: {sc(a.y,H)} | Dec {sc(b.y,pd.Series(F(b),b.index)>=t)}')
        print('\n   '.join(o))
    a=d[(d.resort=='palisades')]; print(a[(a.n>=2)|a.live][['day','n','lifts','ran','avg','nws','w700','dir']].round().to_string())
