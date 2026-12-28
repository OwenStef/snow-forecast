import sys; from feat3 import *
from sb2 import ft,pp,snow,gw,fo,boot,sg,Parallel,delayed
print('\n=== WT'); W=dict(ec=.8,gfs=.5,nbm=2.7,hrrr=1.4,icon=.6,gem=.5,ukmo=1.1,arp=.5,cma=.8); K=['palisades','kirkwood','snowbird','parkcity','bigsky']
def st(tag,days,lead):
    D={m:load(GU,REN.get(m,m) if tag=='run' else m,tag) for m in MG}; O=[]
    for day in days:
        iss=str((pd.Timestamp(day)-pd.Timedelta(days=lead)).date())
        for r in K:
            i=P.index[P.resort==r][0]; w=int(pd.Timestamp(day+' 06:00',tz=P.tz[i]).timestamp())+3600*np.arange(1,13); v={}
            for m in MG:
                x=D[m].get(iss) if tag=='run' else D[m]
                if x is None: continue
                h=hourly(x[0],x[1][[i]],w)[0]
                if np.isfinite(h).sum()>=10: v[SHORT[m]]=np.nanmean(h)
            if len(v)>=5: O.append((r,day,np.mean(list(v.values())),sum(W[k]*z for k,z in v.items())/sum(W[k] for k in v)))
    return pd.DataFrame(O,columns=['resort','day','eq','wt'])
S=pd.concat([pd.read_parquet(f's{i}.parquet') for i in(6,7,8)]).drop_duplicates(['resort','day'])
a=st('st',[str(d.date()) for d in pd.date_range('2025-11-15','2026-05-12')],0); b=st('run',[str(d.date()) for d in pd.date_range('2026-11-27','2026-12-27')],1); X=pd.concat([a,b])
q=gw[gw.resort.isin(K)].groupby(['resort','day']).agg(n=('y','sum'),k=('y','size')).reset_index().query('k>=3').merge(X,on=['resort','day']).merge(S,on=['resort','day']).dropna(subset=['snow']).reset_index(drop=True); q['y']=(q.n>=2).astype(int); q['lift']='A'; q['e']=np.where(q.resort.isin(['palisades','bigsky']),0,snow(q)); w=pd.to_datetime(q.day).dt.strftime('%G%V').values; y=q.y.values; print(len(q),y.sum(),'wt/eq',(q['wt']/q['eq']).groupby(q.resort).mean().round(3).to_dict())
def run(sd):
    F=fo(w,sd); p={c:np.zeros(len(q)) for c in('eq','wt')}
    for r in K:
        for f in np.unique(F):
            j=((q.resort==r)&(F==f)).values; i=((q.resort==r)&(F!=f)).values
            if j.any():
                for c in p: s=q.assign(x=q[c]); p[c][j]=pp(ft(s[i],['A'],r not in('palisades','bigsky')),s[j])
    d=(p['eq']-y)**2-(p['wt']-y)**2; return f'{sd}: equal {((p["eq"]-y)**2).mean():.4f} weighted {((p["wt"]-y)**2).mean():.4f} better {boot(d,w):.3f} | '+' '.join(f'{r} {boot(d[q.resort==r],w[q.resort==r]):.2f}' for r in K)+f' | Dec gain {d[q.day>"2026-10"].mean():+.4f}'
for o in Parallel(4)(delayed(run)(s) for s in range(4)): print(o)
