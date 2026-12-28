import pandas as pd,numpy as np,warnings; warnings.filterwarnings('ignore')
NAMED=['palisades','mammoth','crystal','deervalley','junemountain','winterpark']; GS=['g_'+x for x in 'ec gfs nbm hrrr icon ukmo arp cma gem'.split()]
CUT=dict(palisades=29,mammoth=34,heavenly=36,kirkwood=31,deervalley=28)
def labels():
    g=pd.read_parquet('lab.parquet'); g['day']=g.day.dt.strftime('%Y-%m-%d'); s=g[g.insvc|g.wind|(g.h>0)]; s=s.assign(hd=s.h>0); d=s.groupby(['resort','day']).agg(lifts=('lift','size'),ran=('open','sum'),wind=('wind','sum'),hold=('hd','sum'),shut=('shut','sum')).reset_index()
    d['n']=np.where(d.resort.isin(NAMED),d.wind,d.hold); d['src']='status'
    r=pd.read_csv('/home/user/evmonaha880/tahoe-lift-rulebook/results/baseline_lift_days.csv.gz',low_memory=False); r=r[(r.in_season==1)&(r.date>='2023-11')&(r.date<'2025-10')]
    r=r.assign(wu=((r.held_wind==1)|(r.held_unstated==1)).astype(int)).groupby('date').agg(lifts=('lift','size'),n=('wu','sum'),wind=('held_wind','sum'),crest=('day_gust','max')).reset_index().rename(columns={'date':'day'}); r['resort']='palisades'; r['src']='posts'
    r['n']=r.wind; d=pd.concat([d,r],ignore_index=True); d=d[d.lifts>=3]; d['y']=(d.n>=2).astype(int); return d
def feats():
    a=pd.read_parquet('feat3_st.parquet'); b=pd.read_parquet('feat3_run.parquet'); f=pd.concat([a,b],ignore_index=True)
    # fill a model that was missing that season from the others, resort by resort
    ref=a[a[GS].notna().all(axis=1)]; mis=f[GS].isna()
    for r,i in f.groupby('resort').groups.items():
        R=ref[ref.resort==r][GS]; mu,sd=R.mean(),R.std(); X=f.loc[i,GS]; z=(X-mu)/sd; m=z.mean(axis=1); f.loc[i,GS]=X.fillna(pd.DataFrame({c:mu[c]+m*sd[c] for c in GS}))
    f['raw']=f.avg; f['avg']=f[GS].mean(axis=1); f['lo'],f['hi'],f['sd']=f[GS].min(axis=1),f[GS].max(axis=1),f[GS].std(axis=1); return f
def table():
    d=labels(); f=feats(); d['live']=d.day>'2026-11'; o=[d[~d.live].merge(f[f.lead==0],on=['resort','day'])]+[d[d.live].merge(f[f.lead==l],on=['resort','day']) for l in range(1,6)]
    d=pd.concat(o,ignore_index=True); d['wk']=pd.to_datetime(d.day).dt.strftime('%G-%V'); d['win']=np.where(d.day<'2024-08','23-24',np.where(d.day<'2025-08','24-25',np.where(d.live,'Dec26','25-26'))); return d
if __name__=='__main__':
    d=table(); d.to_parquet('t3.parquet'); x=d[d.lead<=1]; print(x.groupby(['resort','win']).y.agg(['sum','size']).unstack().fillna(0).astype(int).to_string()); print(abs(x.avg-x.raw).groupby(x.win).mean())
