from t9 import *
from tt import *
import build
o2=pd.read_parquet('obs/snotel.parquet')[['st','date','TAVG']]; o2['date']=pd.to_datetime(o2.date).dt.strftime('%Y-%m-%d')
WH=np.array([1,.5,.5,3.6,.5,1.7,.5,.5,.6,.5,1.]); WL=np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5]); WM=(WH+WL)/2
w=o.merge(o2,on=['st','date']); w=w[w.TAVG.between(-40,90)&(w.TAVG<=w.TMAX+1)&(w.TAVG>=w.TMIN-1)].reset_index(drop=True); win=w[w.date<'2026-07-01']; r=[]
for m in MODELS:
    q={'icon':'dwd_icon','gem':'cmc_gem_gdps'}.get(m,m); z=np.load(f'fc/st_{q}.npz'); t,c,E=z['t'],z['c'],el(z['E']); dt=int(z['dt']); n=86400//dt; j=np.searchsorted(t,win.u.values); x=np.full(len(win),np.nan); ok=j+n<len(t); ok[ok]=(t[j[ok]+n]-t[j[ok]]==86400)&(t[j[ok]]-win.u.values[ok]<dt); x[ok]=np.mean([c[win.i.values[ok],j[ok]+k] for k in range(n)],0); r.append((x+(E-EL)[win.i.values]*.0065)*1.8+32)
def sc(l,X,y,day):
    k=(np.isfinite(X).sum(1)>=8); X,y,day=X[k],y[k],day[k]; a,b=av(X,np.ones(11)),av(X,WM); u,ii=np.unique(day,return_inverse=True); q=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); z=100*(np.bincount(ii,abs(b-y))[q].sum(1)/np.bincount(ii,abs(a-y))[q].sum(1)-1); print(l,len(y),f'{abs(a-y).mean():.2f}->{abs(b-y).mean():.2f} {100*(abs(b-y).mean()/abs(a-y).mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) bias {(a-y).mean():+.1f}->{(b-y).mean():+.1f}')
X=np.stack(r,1); e=(win.date<'2025-07-01').values; print('WM',WM); sc('mean temp 24-25',X[e],win.TAVG.values[e],win.date.values[e]); sc('mean temp 25-26',X[~e],win.TAVG.values[~e],win.date.values[~e])
out={1:[],2:[],3:[]}
for d in pd.date_range('2026-09-26','2026-12-24'):
    T=[]
    for m in MODELS:
        q=file(m,f'{d:%Y%m%d}')
        if not q: T.append(np.full((len(EL),97),np.nan)); continue
        z=np.load(f'fc/{q}_{d:%Y%m%d}.npz'); hr,t=(z['th'],z['t']) if 'th' in z else (z['hr'],z['t']); E=el(np.load(f'fc/cell_{q}.npz')['E']); h=np.arange(97); k=np.clip(np.searchsorted(hr,h),1,len(hr)-1); f=np.clip((h-hr[k-1])/(hr[k]-hr[k-1]),0,1); x=t[:,k-1]*(1-f)+t[:,k]*f; x[:,h>hr[-1]]=np.nan; T.append(((x+((E-EL)*.0065)[:,None])*1.8+32))
    T=np.stack(T)
    for L in(1,2,3):
        W=w[w.date==f'{d+pd.Timedelta(days=L-1):%Y-%m-%d}']; h=((W.u.values-int(d.timestamp()))//3600); out[L].append((np.mean([T[:,W.i.values,h+k] for k in range(24)],0).T,W.TAVG.values,W.date.values))
for L in out: sc(f'mean temp fall day {L}',*[np.concatenate(x) for x in zip(*out[L])])
