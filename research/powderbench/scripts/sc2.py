import numpy as np,pandas as pd,os,glob,datetime as dt,build; build.H=96
from build import parts,hourly,MODELS,N
p=build.p; W1=np.array([.7,1,.8,2.5,1.7,1,.7,1.7,.6,.4,.1]); W2=np.array([.5,1.8,.7,2,1,1.1,.8,1.8,.5,.2,.4])
def mix(a,w): f=np.isfinite(a); s=(f*w).sum(0); return (np.where(f,a,0)*w).sum(0)/np.where(s>0,s,np.nan)
FN={'icon':['dwd_icon_global_native','dwd_icon'],'gem':['cmc_gem_gdps_15km']}
o=pd.read_csv('obs.csv'); o=o[o.q.isna()&(o.snow>=0)&(o.snow<=48)]; have=dict(zip(zip(o.station_id,o.date),o.snow)); wst=p.west.values
rows=[]
for d in pd.date_range('2026-11-21','2026-12-18'):
    ds=f'{d:%Y%m%d}'; days=np.full((11,3,N),np.nan)
    for k,m in enumerate(MODELS):
        for q in FN.get(m,[m]):
            if os.path.exists(f'fc/{q}_{ds}.npz'):
                z=np.load(f'fc/{q}_{ds}.npz'); x,t=hourly(z['ph'],z['p'],z['th'],z['t'],96); s=parts(x,t,np.load(f'fc/cell_{q}.npz')['E'])[2]; st=(12-p.tz.values)[:,None]
                for L in range(3): days[k,L]=np.take_along_axis(s,st+24*L+np.arange(24)[None],1).sum(1)
                break
    tr=[]
    for i,s in enumerate(p.id):
        v=[have.get((s,f'{d+pd.Timedelta(days=L+int(p.off[i])):%Y-%m-%d}'),np.nan) for L in range(3)]; c=np.cumsum(v)
        tr+=[(s,24*(L+1),c[L],bool(wst[i]),p.state[i]) for L in range(3) if np.isfinite(c[L])]
    tr=pd.DataFrame(tr,columns=['station_id','horizon_h','truth_in','west','state']); out={}
    for n,(a,b) in {'STORM SENSE':(W1,W2),'ours, equal weights':(np.ones(11),)*2}.items():
        c=np.cumsum([mix(days[:,L],np.where(wst[None],(a if L==0 else b)[:,None],1)) for L in range(3)],0); out[n]=pd.concat([pd.DataFrame(dict(station_id=p.id,horizon_h=24*(L+1),v=c[L])) for L in range(3)])
    for f in glob.glob(f'subs/data/submissions/observers/{d:%Y-%m-%d}/*.csv'): out[os.path.basename(f)[:-4]]=pd.read_csv(f,usecols=['station_id','horizon_h','snowfall_in']).rename(columns={'snowfall_in':'v'})
    for n,x in out.items(): tr=tr.merge(x.rename(columns={'v':n}).drop_duplicates(['station_id','horizon_h']),on=['station_id','horizon_h'],how='left')
    tr['day']=ds; rows.append(tr)
D=pd.concat(rows,ignore_index=True); D.to_pickle('D.pkl'); print(D.shape)
cov=D.notna().mean().round(2); core=[c for c in D.columns if c not in('station_id','horizon_h','truth_in','west','state','day') and cov[c]>.8]; print('left out',{c:cov[c] for c in D.columns if cov[c]<=.8}); C=D.dropna(subset=core)
pd.set_option('display.width',250)
gs=np.arange(.4,1.6,.02)
for name,X in(('WEST observers',C[C.west]),('OTHER US observers',C[~C.west])):
    y=X.truth_in; cl=(X['baseline-climatology']-y).abs().mean(); r=[]; g=X.horizon_h==24; e0=X.day<'20261205'
    for t in core:
        e=X[t]-y; a=(X[t]>=6)&g; b=(y>=6)&g; k=min(gs,key=lambda q:(X[t]*q-y)[e0].abs().mean())
        r.append(dict(team=t,mae=e.abs().mean(),skill=100*(1-e.abs().mean()/cl),bias=e.mean(),total=X[t].sum()/y.sum(),rmse=(e**2).mean()**.5,mae24=e.abs()[g].mean(),csi6=(a&b).sum()/max((a|b).sum(),1),hit6=(a&b).sum()/b.sum(),false6=(a&~b).sum()/max(a.sum(),1),big=e.abs()[b].mean(),k=k,late=e[~e0].abs().mean(),late_scaled=(X[t]*k-y)[~e0].abs().mean()))
    print(name,len(X),X.day.nunique(),'days',X.station_id.nunique(),'stations; 6 in days',int(((y>=6)&g).sum())); print(pd.DataFrame(r).sort_values('mae').round(3).to_string(index=False))
    rng=np.random.default_rng(0)
    for t in('baseline-consensus','deep-powder','baseline-ecmwf','baseline-openmeteo'):
        if t in core:
            dd=(X['STORM SENSE']-y).abs()-(X[t]-y).abs(); G=dd.groupby(X.day).agg(['sum','size']); b=G.groupby(np.arange(len(G))//3).sum().values; q=b[rng.integers(0,len(b),(4000,len(b)))].sum(1); m=q[:,0]/q[:,1]; print(' vs',t,round(dd.mean(),3),np.quantile(m,[.05,.95]).round(3))
