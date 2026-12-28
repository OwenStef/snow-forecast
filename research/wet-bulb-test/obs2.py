# one row per station-hour: routine METAR nearest the hour, with a clean rain or snow report
import pandas as pd,numpy as np,pyarrow.parquet as pq
wx=[f'pres_wx_{k}{i}' for k in('MW','AU','AW') for i in(1,2,3)]
d=pd.read_parquet('obs/raw.parquet',columns=['STATION','DATE','LATITUDE','LONGITUDE','ELEVATION','temperature','temperature_Quality_Code','temperature_Report_Type','dew_point_temperature','precipitation']+wx,filters=[('temperature_Report_Type','=','FM15')])
d['t']=pd.to_datetime(d.DATE)
d=d.reset_index(drop=True)
grp={}
for k in('MW','AU','AW'): grp[k]=(d[f'pres_wx_{k}1'].fillna('').replace({'nan':'','None':''})+' '+d[f'pres_wx_{k}2'].fillna('').replace({'nan':'','None':''})+' '+d[f'pres_wx_{k}3'].fillna('').replace({'nan':'','None':''}))
def kind(s):
    snow=s.str.contains(r'SN|SG'); rain=s.str.contains(r'(?<!FZ)(?:RA|DZ)'); bad=s.str.contains(r'FZRA|FZDZ|PL|UP|GR|GS|RA:6[89]|RASN|SNRA|VCSH')
    blow=s.str.contains('BLSN|DRSN')&~s.str.replace('BLSN|DRSN','',regex=True).str.contains('SN'); snow&=~blow
    return np.select([bad|(snow&rain),snow,rain],['x','S','R'],'')
for k in grp: d['k'+k]=kind(grp[k])
print(d.groupby(["kMW","kAU","kAW"]).size())
ks=d[['kMW','kAU','kAW']]; has=lambda c:(ks==c).any(axis=1)
d['kind']=np.select([has('x')|(has('S')&has('R')),has('S'),has('R')],['x','S','R'],'')
for c in['LATITUDE','LONGITUDE','ELEVATION','temperature','dew_point_temperature','precipitation']: d[c]=pd.to_numeric(d[c],errors='coerce')
print(d.temperature_Quality_Code.value_counts().to_dict()); print('minutes',d.t.dt.minute.value_counts().head(8).to_dict())
d=d[~d.temperature_Quality_Code.isin(['2','3','6','7'])]
d['hour']=d.t.dt.round('h'); d['off']=(d.t-d.hour).abs(); d=d[d.off<=pd.Timedelta('15min')].sort_values('off').drop_duplicates(['STATION','hour'])
d=d.rename(columns={'temperature':'T','dew_point_temperature':'Td','precipitation':'P','LATITUDE':'lat','LONGITUDE':'lon','ELEVATION':'elev'})[['STATION','hour','lat','lon','elev','T','Td','P','kind']]
d=d[d.kind!='']; d.to_parquet('obs/hourly.parquet')
n=d[(d.kind!='x')&d['T'].between(-3,6)]; n=n.assign(w=(n.hour+pd.DateOffset(months=6)).dt.year)
print(d.kind.value_counts()); m=n[n.hour.dt.month.isin([11,12,1,2,3,4])]; print(m.groupby(['w','kind']).size().unstack())
c=m.groupby('STATION').size(); print((c>=30).sum(),(c>=100).sum(),c.describe()); print(d[['lat','lon','elev']].describe())
print(n[(n['T']<-0.5)&(n.kind=='R')].shape,n[(n['T']>4)&(n.kind=='S')].shape)
