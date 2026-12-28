import numpy as np,pandas as pd,sys,warnings; warnings.filterwarnings('ignore')
from sklearn.linear_model import LogisticRegression; from sklearn.metrics import roc_auc_score
from data3 import CUT
class Pool:   # shared curve + each resort's own shift and slope, held back by a penalty
    def __init__(s,cols,a=1.5,b=.5,C=1.): s.cols,s.a,s.b,s.C=cols,a,b,C
    def X(s,d):
        Z=((d[s.cols]-s.mu)/s.sd).fillna(0).values; R=np.array([[r==q for q in s.R] for r in d.resort],float); return np.c_[Z,R*s.a]+0 if not s.b else np.c_[Z,R*s.a,R*Z[:,:1]*s.b]
    def fit(s,d): s.mu,s.sd=d[s.cols].mean(),d[s.cols].std(); s.R=sorted(d.resort.unique()); s.m=LogisticRegression(C=s.C,max_iter=2000).fit(s.X(d),d.y); return s
    def p(s,d): return s.m.predict_proba(s.X(d))[:,1]
def lowo(d,mk,by='wk'):
    p=pd.Series(np.nan,d.index)
    for w,i in d.groupby(by).groups.items(): p[i]=mk().fit(d.drop(i)).p(d.loc[i])
    return p
class Base:
    def fit(s,d): s.r=(d.groupby('resort').y.sum()+.5)/(d.groupby('resort').y.size()+1); return s
    def p(s,d): return d.resort.map(s.r).fillna(.1).values
class Warn:
    def k(s,d): return d.resort+np.where(d.avg.round()>=d.resort.map(CUT).fillna(55),'+','-')
    def fit(s,d): g=d.groupby(s.k(d)).y; s.r=(g.sum()+.5)/(g.size()+1); s.b=d.y.mean(); return s
    def p(s,d): return s.k(d).map(s.r).fillna(s.b).values
def boot(d,a,b,n=2000,seed=1):   # share of week resamples in which a has the lower Brier
    e=((a-d.y)**2-(b-d.y)**2).groupby(d.wk).sum().values; r=np.random.default_rng(seed); return (e[r.integers(0,len(e),(n,len(e)))].sum(1)<0).mean()
br=lambda d,p:((p-d.y)**2).mean()
