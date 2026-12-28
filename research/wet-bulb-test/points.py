import pandas as pd
d=pd.read_parquet('obs/hourly.parquet'); n=d[(d.kind!='x')&d['T'].between(-3,6)&d.hour.dt.month.isin([11,12,1,2,3,4])]
c=n.assign(w=(n.hour+pd.DateOffset(months=6)).dt.year).groupby(['STATION','w']).size().unstack(fill_value=0); keep=c[(c[2025]+c[2026])>=30].index
a=d[d.STATION.isin(keep)].groupby('STATION')[['lat','lon','elev']].median().reset_index().rename(columns={'STATION':'id'}); a['net']='air'
s=pd.read_csv('doc/snotel.csv'); s=pd.DataFrame(dict(id=s.stationTriplet,lat=s.latitude,lon=s.longitude,elev=s.elevation*.3048,net='sno',tz=s.dataTimeZone))
p=pd.concat([a,s],ignore_index=True); p=p[(p.elev>-100)].reset_index(drop=True); p.to_csv('points.csv',index=False); print(p.net.value_counts())
