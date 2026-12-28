from wfit import *
a=pd.read_pickle('W.pkl'); a=a[a.gmean.notna()&a.sp.notna()&a.az.notna()]; h=a.groupby(['resort','lift']).y.sum(); a=a[[h[k]>=5 for k in zip(a.resort,a.lift)]]
WIND=['palisades','mammoth','sugarloaf','sundayriver','heavenly','keystone','deervalley','crystal','jacksonhole']; a=a[a.resort.isin(WIND)]  # wind beat the usual rate in 90%+
r=np.random.default_rng(0); keep=(a.resort!='palisades')|(a.day>='2021-07'); a=a[keep].reset_index(drop=True); a['L']=a.resort+a.lift; print(a.groupby('resort').agg(l=('lift','nunique'),y=('y','sum'),n=('y','size')).T.to_string())
I=dum(a.L); R=dum(a.resort); G=(a.gmean/10).values; y=a.y.values; rw=(a.resort+a.wk).values; F=folds(rw,10)
z=lambda v:(v-np.nanmean(v))/np.nanstd(v); base=np.c_[I,R*G[:,None]]
# shelter: positive = ground upwind rises above the lift. centred within lift so it only uses the change with wind direction
sh=(a.shel-a.groupby('L').shel.transform('mean')).fillna(0).values/10; cr=(a.cr-a.groupby('L').cr.transform('mean')).values
Rd=np.radians(a.dir.values); D=np.c_[G*np.sin(Rd),G*np.cos(Rd)]; RD=np.c_[R*D[:,[0]],R*D[:,[1]]]
det=a.det.eq('yes').astype(float).values; gon=a.cls.isin(['gondola','cable_car']).astype(float).values; hi=z(a.tpi1500.values)
S={'speed':base,'+crosswind':np.c_[base,cr*G],'+shelter':np.c_[base,sh*G],'+both':np.c_[base,cr*G,sh*G],'+resort direction':np.c_[base,RD],'+resort dir, both':np.c_[base,RD,cr*G,sh*G]}
def job(k): return k,cv(S[k],y,F),LR(C=3.,max_iter=300).fit(S[k],y).coef_[0]
def loro(k,x): # shared effect learned without resort x: fit residual effect on others, apply to x
    t=a.resort.values!=x; m=LR(C=3.,max_iter=300).fit(S[k][t],y[t]); n=S[k].shape[1]-base.shape[1]; e=S[k][~t][:,-n:]@m.coef_[0][-n:]; g=F[~t]; b=base[~t]; keepc=b.any(0); b=b[:,keepc]; yy=y[~t]; p0=np.zeros(len(yy)); p1=p0.copy()
    for f in np.unique(g):
        q=g!=f; m0=LR(C=3.,max_iter=300).fit(b[q],yy[q]); p0[~q]=m0.predict_proba(b[~q])[:,1]; m1=LR(C=3.,max_iter=300).fit(np.c_[b,e][q]*np.r_[np.ones(b.shape[1]),1],yy[q]); p1[~q]=1/(1+np.exp(-(m0.decision_function(b[~q])+e[~q])))
    return x,k,round(ll(yy,p0).sum()-ll(yy,p1).sum(),1),boot(ll(yy,p0)-ll(yy,p1),rw[~t])
O=Parallel(4)(delayed(job)(k) for k in S); P={k:ll(y,p) for k,p,_ in O}
for k,p,c in O: print(f'{k:20s} log score {P[k].sum():.1f} beats speed {boot(P["speed"]-P[k],rw):.0%}', 'coef',c[base.shape[1]:].round(2) if k in('+crosswind','+shelter','+both') else '')
print('resort left out: gain in log score from the shared effect, share of resamples better')
for x in Parallel(4)(delayed(loro)(k,x) for k in('+crosswind','+shelter') for x in a.resort.unique()): print(x)
# what kind of lift holds at lower gusts: midpoints vs traits
m=LR(C=3.,max_iter=300).fit(base,y); L,ix=np.unique(a.L,return_index=True); q=a.loc[ix].copy(); sl=m.coef_[0][I.shape[1]:]; rr=np.unique(a.resort); s_=np.array([sl[list(rr).index(x)] for x in q.resort]); q['mid']=-(m.intercept_[0]+m.coef_[0][:len(L)])/s_*10; q['rel']=q.mid-q.groupby('resort').mid.transform('mean')
q['topf']=q.top-q.groupby('resort').top.transform('mean'); q['tp']=q.tpi1500-q.groupby('resort').tpi1500.transform('mean'); q['ln']=q.length-q.groupby('resort').length.transform('mean'); q=q[q.mid.between(0,120)]
print(len(q),'lifts; corr of holding point (vs own resort average) with top height, ridge exposure, length:',q[['rel','topf','tp','ln']].corr(method='spearman').rel.round(2).to_dict()); q['kind']=np.where(q.cls.isin(['gondola','cable_car']),'gondola/tram',np.where(q.det=='yes','detachable','other chair')); print(q.groupby('kind').rel.agg(['mean','median','size']).round(1)); q[['resort','lift','mid','rel','topf','tp','ln','kind','az']].to_csv('mid.csv',index=False)
