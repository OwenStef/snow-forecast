from fit3 import *
from sklearn.ensemble import HistGradientBoostingClassifier as H
d=pd.read_parquet('t3.parquet'); d['resort_']=d.resort; t=d[~d.live].reset_index(drop=True); A5=t.resort.isin(CUT)
class WarnR:   # the warning, with its cutoff chosen again on the training weeks (best CSI, as before)
    def fit(s,d):
        s.c={}
        for r,g in d.groupby('resort'):
            a=g.avg.round().values; y=g.y.values==1; s.c[r]=max((((a>=c)&y).sum()/max(1,((a>=c)|y).sum()),c) for c in np.unique(a))[1]
        g=d.groupby(s.k(d)).y; s.r=(g.sum()+.5)/(g.size()+1); return s
    def k(s,d): return d.resort+np.where(d.avg.round()>=d.resort.map(s.c),'+','-')
    def p(s,d): return s.k(d).map(s.r).fillna(.1).values
class GB:
    F=['avg','mean','spd','hrs30','sd','hi','lo','w700','u','v','base']+[c for c in t if c.startswith('g_')]
    def fit(s,d): s.b=Base().fit(d); s.m=H(max_iter=60,max_depth=3,learning_rate=.06,min_samples_leaf=25,l2_regularization=5).fit(s.X(d),d.y); return s
    def X(s,d): return d.assign(base=s.b.p(d))[s.F].astype(float)
    def p(s,d): return s.m.predict_proba(s.X(d))[:,1]
B=lowo(t,Base); W=lowo(t,Warn); WR=lowo(t,WarnR); G=lowo(t,lambda:Pool(['avg'],2,0,3)); M=lowo(t,lambda:Pool(['mean'],2,0,3)); T=lowo(t,GB)
MR=lambda p,m:round(1e3*br(t[m],p[m]),1)
print('trees all',MR(T,A5|True),'five',MR(T,A5),'mean',MR(M,A5|True),MR(M,A5),'P(trees<mean)',boot(t,T,M))
print('resort           holds/days  usual warn warnRetuned gust mean trees | mean beats: usual warn warnRetuned | mean sum of chances vs seen | gust beats usual warnR')
for r in sorted(t.resort.unique()):
    m=t.resort==r; q=t[m]
    print(f'{r:15s}{q.y.sum():4d}/{len(q):4d}',*(f'{MR(p,m):7.1f}' for p in(B,W,WR,G,M,T)),'|',*(f'{boot(q,M[m],p[m]):.2f}' for p in(B,W,WR)),'|',f'{M[m].sum():.0f} vs {q.y.sum()} | {boot(q,G[m],B[m]):.2f} {boot(q,G[m],WR[m]):.2f}')
print('five: mean beats warn',boot(t[A5],M[A5],W[A5]),'retuned',boot(t[A5],M[A5],WR[A5]),'gust beats',boot(t[A5],G[A5],W[A5]),boot(t[A5],G[A5],WR[A5]))
for nm,p,m in(('mean, five',M,A5),('mean, others',M,~A5),('gust, five',G,A5)):
    b=pd.cut(p[m],[0,.05,.1,.2,.3,.4,.5,.6,.7,.8,1]); print(nm); print(pd.DataFrame({'n':t[m].groupby(b).y.size(),'said':p[m].groupby(b).mean().round(2),'held':t[m].groupby(b).y.mean().round(2)}).T.to_string())
# whole winters out at Palisades
z=t[(t.resort=='palisades')].reset_index(drop=True); 
for n,mk in(('usual',Base),('warn',Warn),('warnR',WarnR),('gust',lambda:Pool(['avg'],0,0,3)),('mean',lambda:Pool(['mean'],0,0,3))):
    p=lowo(z,mk,'win'); print('winter out',n,{w:round(1e3*br(z[z.win==w],p[z.win==w]),1) for w in z.win.unique()},round(1e3*br(z,p),1), {w:round(float(p[z.win==w].sum())) for w in z.win.unique()})
