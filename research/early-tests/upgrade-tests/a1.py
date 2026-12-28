from lib import *
Z={m:np.load(f'T_{m}.npz') for m in MS}
T=np.nanmean([Z[m]['T'][:,0] for m in MS],0);Ts=T.mean(1)
P=np.nanmean([Z[m]['P'][:,0] for m in MS],0);Tw=(T*(P+.01)).sum(1)/(P+.01).sum(1)
b=[-30,-14,-11,-9,-7,-5,-4,-3,-2,-1,0,1,2,3,4,6]
print('GHCN: observed snow/observed water by forecast wet-hour temp; and elev')
u=~awdb&(PR>=.1)&np.isfinite(SN)&np.isfinite(Tw);c=pd.cut(Tw,b)
cur=np.clip((2.5-T)/2,0,1)*np.clip(10-.55*T,8,18);cur=(cur*(P+.01)).sum(1)/(P+.01).sum(1)
print(pd.DataFrame(dict(c=c,s=SN,p=PR,m=cur*PR))[u].groupby('c',observed=True).agg(n=('s','size'),s=('s','sum'),p=('p','sum'),m=('m','sum')).assign(r=lambda x:x.s/x.p,cur=lambda x:x.m/x.p).round(2).to_string())
print('SNOTEL: WTEQ/PREC, depth gain/WTEQ gain')
u=awdb&(PR>=.1)&np.isfinite(SW)&np.isfinite(Tw)&np.isfinite(DEP)
sh=(np.clip((2.5-T)/2,0,1)*(P+.01)).sum(1)/(P+.01).sum(1)
q=pd.DataFrame(dict(c=c,sw=SW,p=PR,dep=np.clip(DEP,0,None),msh=sh*PR,m=cur*PR))[u].groupby('c',observed=True).agg(n=('sw','size'),sw=('sw','sum'),p=('p','sum'),dep=('dep','sum'),msh=('msh','sum'),m=('m','sum'))
print(q.assign(share=q.sw/q.p,curshare=q.msh/q.p,ratio=q.dep/q.sw,inperin=q.dep/q.p,cur=q.m/q.p).round(2).to_string())
for nm,x in (('G',~awdb&(SN>0)),('S',awdb&(SW>=.1))): print(nm,pd.Series(wk[x]).value_counts().sort_index().to_dict())
