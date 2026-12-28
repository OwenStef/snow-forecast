from fit3 import *
d=pd.read_parquet('t3.parquet'); t=d[~d.live].reset_index(drop=True); A5=t.resort.isin(CUT)
for c in 'w700 u v spd mean hrs30 sd hi lo w7ec w7gf'.split()+[x for x in t if x.startswith('g_')]: t[c]=t[c].astype(float)
t['e700']=t.w700*t.u; t['n700']=t.w700*t.v; t['l']=np.log(t.avg.clip(5)); 
print(t.groupby('win')[['w700','spd','hrs30']].apply(lambda q:q.isna().mean()).round(2).to_string())
B=lowo(t,Base); W=lowo(t,Warn); P0=lowo(t,lambda:Pool(['avg'],2,0,3))
def rep(n,p,ref=P0):
    out=[]
    for m in(A5|True,A5,t.resort=='palisades',t.resort=='mammoth',t.resort=='heavenly',t.resort=='kirkwood',t.resort=='deervalley'):
        out.append(f'{1e3*br(t[m],p[m]):6.1f} {roc_auc_score(t.y[m],p[m]):.3f}')
    print(f'{n:26s}',' | '.join(out),'  beats gust-only',round(boot(t,p,ref),2),'five',round(boot(t[A5],p[A5],ref[A5]),2),flush=True)
print(' '*26,'all | five | palisades | mammoth | heavenly | kirkwood | deervalley: Brier x1000, AUC')
rep('usual rate',B); rep('todays warning',W); rep('gust avg',P0)
S={'gust avg, own slope':['avg'],'log gust':['l'],'gust+gust2 log':['avg','l'],'speed':['spd'],'gust+speed':['avg','spd'],'day mean':['mean'],'gust+mean':['avg','mean'],'gust+hrs30':['avg','hrs30'],'gust+spread':['avg','sd'],'max model':['hi'],'min model':['lo'],'700':['w700'],'gust+700':['avg','w700'],'gust+700 dir':['avg','e700','n700'],'gust+dir only':['avg','u','v'],'all wind':['avg','spd','mean','hrs30','sd','w700','e700','n700']}
for x in [c for c in t if c.startswith('g_')]: S['only '+x]=[x]
S['nine models']=[c for c in t if c.startswith('g_')]
for k,c in S.items(): rep(k,lowo(t,lambda:Pool(c,2,.5 if 'own' in k else 0,3 if len(c)<3 else .3)))
