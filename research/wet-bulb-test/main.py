# usage: main.py WINTER(2025|2026|2027)
import sys; from score import *
Y=int(sys.argv[1]); p=pd.read_csv('points.csv').set_index('id'); MO=[11,12,1,2,3,4]
def rules(T,R,el,w):
    Tm=wavg(T,np.ones(11)); W=wb(T,R,el); D=(T-W)[...,0]                # NBM's depression
    Wn=T-D[...,None]
    r={'AIR':(T,1.5),'WET':(W,1.0),'WET-NBM':(Wn,1.0)}
    return r,W,Wn,Tm
def tune(X,truth,w,name):
    best=[]
    for c in np.arange(0,3.01,.25):
        for wd in(1,2,3): s=wavg(share(X,c,wd),w); best.append((((s>=.5)==truth).mean() if truth.dtype==bool else -np.average(abs(s-truth)),c,wd))
    best.sort(reverse=True); print('  tuned',name,[(round(a,4),float(c),wd) for a,c,wd in best[:3]])
o,T,R,P=load('air'); k=((winter(o.hour)==Y)&o.hour.dt.month.isin(MO)&o['T'].between(-3,6)).values&np.isfinite(T[:,0]); o,T,R=o[k].reset_index(drop=True),T[k],R[k]
el=p.elev.loc[o.STATION].values.astype(float); r,W,Wn,Tm=rules(T,R,el,W1); snow=(o.kind=='S').values; day=o.hour.dt.date; mo=o.hour.dt.month
A={k:wavg(share(X,c,2),W1) for k,(X,c) in r.items()}; A['LINE']=share(Tm,1.0,2); A['WET all equal']=wavg(share(W,1.0,2),np.ones(11)); A['WET-line']=share(wavg(W,np.ones(11)),1.0,2)
print(f'== AIRPORTS winter {Y-1}-{Y%100}: {len(o)} hours, {o.STATION.nunique()} stations, snow {snow.mean():.3f}')
ok={k:(s>=.5)==snow for k,s in A.items()}
print(pd.DataFrame({k:dict(right=v.mean(),balanced=(v[snow].mean()+v[~snow].mean())/2,snow_hit=v[snow].mean(),rain_hit=v[~snow].mean(),snowshare=A[k].mean(),brier=((A[k]-snow)**2).mean()) for k,v in ok.items()}).T.round(4).to_string())
print(pd.DataFrame({k:pd.Series(v).groupby(mo).mean() for k,v in ok.items()}).loc[[m for m in MO if m in set(mo)]].assign(n=mo.value_counts()).round(4).to_string())
for a,b in(('WET','AIR'),('WET','LINE'),('WET-NBM','AIR'),('WET-NBM','LINE'),('WET-line','LINE')): print(a,'minus',b,round(100*(ok[a].mean()-ok[b].mean()),2),'pts, 95%',(100*pct_boot(day,ok[a],ok[b])).round(2))
if Y==2025: tune(T,snow,W1,'air'); tune(W,snow,W1,'wet'); tune(Wn,snow,W1,'wet-nbm')
np.savez(f'air_{Y}.npz',**{k.replace(' ','_'):v for k,v in A.items()})
d,T,R,P=load('sno'); k=((winter(d.date)==Y)&d.date.dt.month.isin(MO)).values&(d.pr>=.3).values&(d.pr<6).values; d,T,R,P=d[k].reset_index(drop=True),T[k],R[k],P[k]
f=d.sw/d.pr; g=((d.sw>=0)&(f<=1.3)).values; print(f'== SNOTEL {Y}: {len(d)} days >=0.3in; dropped melt {(d.sw<0).sum()}, share>1.3 {(f>1.3).sum()}'); d,T,R,P,f=d[g].reset_index(drop=True),T[g],R[g],P[g],f[g].clip(0,1).values
w3=np.where(np.isfinite(P)&np.isfinite(T)&np.isfinite(R),np.maximum(P,0)+1e-4,0)*W1; el=np.repeat(p.elev.loc[d.st].values.astype(float),24)
n=len(d); fl=lambda X:X.reshape(-1,11); r,W,Wn,Tm=rules(fl(T),fl(R),el,W1)
S=lambda X,c,wd:np.nansum(np.where(w3>0,share(X.reshape(n,24,11),c,wd),0)*w3,(1,2))/w3.sum((1,2))
B={k:S(X,c,2) for k,(X,c) in r.items()}; tr=d.pr.values; mo=d.date.dt.month
def sc(s,m=slice(None)): return dict(miss=np.average(abs(s-f)[m],weights=tr[m]),mean=np.average(s[m],weights=tr[m]),obs=np.average(f[m],weights=tr[m]))
print(len(d),'days',d.st.nunique(),'stations'); tab={k:sc(s) for k,s in B.items()}; print(pd.DataFrame(tab).T.assign(bias=lambda x:x['mean']-x.obs).round(4).to_string())
mix=(f>0)&(f<1)|((B['AIR']>0)&(B['AIR']<1)); print('mixed days only',mix.sum(),{k:{a:round(float(b),4) for a,b in sc(s,mix).items()} for k,s in B.items()})
print(pd.DataFrame({(k,c):[sc(s,(mo==m).values)[c] for m in MO if (mo==m).any()] for k,s in B.items() for c in('miss','mean')}|{('obs',''):[sc(f,(mo==m).values)['obs'] for m in MO if (mo==m).any()]},index=[m for m in MO if (mo==m).any()]).round(4).to_string())
for a in('WET','WET-NBM'): print(a,'miss minus AIR, day blocks 95%',pct_boot(d.date.dt.date,abs(B[a]-f)*tr/tr.mean(),abs(B['AIR']-f)*tr/tr.mean()).round(4))
if Y==2025:
    for nm,X in(('air',r['AIR'][0]),('wet',r['WET'][0]),('wet-nbm',r['WET-NBM'][0])):
        l=sorted((sc(S(X,c,wd))['miss'],float(c),wd) for c in np.arange(0,3.1,.5) for wd in(1,2,3)); print('  tuned',nm,[(round(a,4),c,q) for a,c,q in l[:3]])
d.assign(f=f,**B).to_parquet(f'sno_{Y}.parquet')
