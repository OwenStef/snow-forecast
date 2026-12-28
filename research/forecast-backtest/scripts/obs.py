import pandas as pd,numpy as np
p=pd.read_csv('points.csv'); ix={a:i for i,a in enumerate(p.id) if p.src[i]!='HH'}
# SNOTEL
s=pd.read_csv('obs/snotel_st.csv').set_index('stationTriplet'); d=pd.read_parquet('obs/snotel.parquet'); d['date']=pd.to_datetime(d.date); d=d.sort_values(['st','date'])
b=d.groupby('st').shift(1); ok=(d.date-b.date)==pd.Timedelta(days=1); w=(d.PREC-b.PREC).where(ok); sw=(d.WTEQ-b.WTEQ).where(ok)
w=w.where((w>=-.4)&(w<=10)).clip(lower=0); sw=sw.where(sw.abs()<=10).clip(lower=0); tz=d.st.map(s.dataTimeZone).fillna(-8)
A=pd.DataFrame(dict(i=d.st.map(ix),start=d.date-pd.to_timedelta(tz,unit='h'),water=w*25.4,swe=sw*25.4,snow=np.nan,known=True))
# GHCN-Daily
g=pd.read_parquet('obs/ghcn.parquet'); g=g[g.id.isin(ix)&g.el.isin(['PRCP','SNOW'])]; g['i']=g.id.map(ix); tm=g[g.el=='PRCP'].set_index(['i','date']).t
g=g.drop_duplicates(['i','date','el']).pivot(index=['i','date'],columns='el',values='v').reset_index(); g=g.join(tm[~tm.index.duplicated()],on=['i','date'])
lon=p.lon.values[g.i]; cc=p.id.str[:2].values[g.i]; h=pd.to_numeric(g.t,errors='coerce'); h=(h//100+(h%100)/60).round()
std=np.where(lon<-141,-9,np.where(lon<-115,-8,np.where(lon<-102,-7,np.where(lon<-87,-6,-5)))) # US zones, near enough: 1 h slips do not matter for days
known=h.notna()&(cc=='US'); end=g.date+pd.to_timedelta(np.where(known,h-std,np.nan),unit='h')
B=pd.DataFrame(dict(i=g.i,start=np.where(known,end-pd.Timedelta(hours=24),g.date),water=g.PRCP/10,swe=np.nan,snow=g.SNOW/25.4,known=known)); B['start']=pd.to_datetime(B.start)
o=pd.concat([A,B]); o=o[o.water.notna()|o.snow.notna()]; o['i']=o.i.astype(int); o=o[(o.start>='2024-10-30')]; o['net']=np.where(p.src.values[o.i]=='SNTL','SNTL',p.id.str[:2].values[o.i]); o.to_parquet('obs/days.parquet'); print(len(o)); print(o.groupby(['net','known']).agg(n=('i','size'),st=('i','nunique'),w=('water','mean'),mx=('water','max'),sn=('snow','count')).to_string())
print(B[known.values].start.dt.hour.value_counts().head(8))
