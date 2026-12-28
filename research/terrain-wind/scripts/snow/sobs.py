import pandas as pd,numpy as np
p=pd.read_csv('points.csv'); ix={a:i for i,a in enumerate(p.id)}; s=pd.read_csv('obs/snotel_st.csv').set_index('stationTriplet'); d=pd.read_parquet('obs/snotel.parquet'); d=d[d.st.isin(ix)]; d['date']=pd.to_datetime(d.date); d=d.sort_values(['st','date'])
b=d.groupby('st').shift(1); ok=(d.date-b.date)==pd.Timedelta(days=1); w=(d.PREC-b.PREC).where(ok); sw=(d.WTEQ-b.WTEQ).where(ok); w=w.where((w>=-.4)&(w<=10)).clip(lower=0); sw=sw.where(sw.abs()<=10).clip(lower=0); tz=d.st.map(s.dataTimeZone).fillna(-8)
A=pd.DataFrame(dict(i=d.st.map(ix),start=d.date-pd.to_timedelta(tz,unit='h'),water=w*25.4,swe=sw*25.4)); A=A[A.water.notna()|A.swe.notna()]; A.to_parquet('obs/days.parquet'); print(len(A),A.i.nunique(),A.start.min(),A.start.max(),tz.value_counts().to_dict())
