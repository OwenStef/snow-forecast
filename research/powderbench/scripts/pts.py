import pandas as pd
s=pd.read_csv('meta.csv'); W={'WA':-8,'OR':-8,'CA':-8,'NV':-8,'ID':-7,'UT':-7,'MT':-7,'WY':-7,'CO':-7,'AZ':-7,'NM':-7}
C='AR LA MO IA MN WI IL TX OK KS NE SD ND AL MS TN'.split()
s['tz']=[W.get(x,-6 if x in C else -5) for x in s.state]; s.loc[(s.state=='ID')&(s.latitude>45.5),'tz']=-8
pd.DataFrame(dict(id=s.station_id,lat=s.latitude,lon=s.longitude,elev=s.elevation_ft*.3048,tz=s.tz,state=s.state,off=s.day_offset,west=s.state.isin(list(W)))).to_csv('points.csv',index=False); print(s.state.isin(list(W)).sum(),len(s))
