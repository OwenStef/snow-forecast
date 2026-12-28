import pandas as pd,io,urllib.request,concurrent.futures as cf
st=pd.read_csv('doc/st.csv'); W='WA OR CA ID NV UT AZ MT WY CO NM'.split()
s=st[st.STATE.isin(W)&st.ICAO.fillna('').str.startswith('K')&(st.ISO_CODE=='US')]; print(len(s),'stations')
s.to_csv('doc/west.csv',index=False)
C=['STATION','DATE','LATITUDE','LONGITUDE','ELEVATION','temperature','temperature_Quality_Code','temperature_Report_Type','dew_point_temperature','dew_point_temperature_Quality_Code','wet_bulb_temperature','relative_humidity','precipitation','precipitation_Report_Type','precipitation_Quality_Code']+[f'pres_wx_{k}{i}' for k in('MW','AU','AW') for i in(1,2,3)]
def g(a):
    i,y=a
    for t in range(3):
        try:
            b=urllib.request.urlopen(f'https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/access/by-year/{y}/parquet/GHCNh_{i}_{y}.parquet',timeout=60).read()
            d=pd.read_parquet(io.BytesIO(b)); m=d.DATE.str[5:7].astype(int)
            return d[(m<=5)|(m>=10)].reindex(columns=C).astype(str)
        except urllib.error.HTTPError as e:
            if e.code in(403,404): return None
        except Exception as e: err=e
    print(a,err)
with cf.ThreadPoolExecutor(12) as ex: r=[x for x in ex.map(g,[(i,y) for i in s.GHCN_ID for y in(2024,2025,2026)]) if x is not None]
d=pd.concat(r); d.to_parquet('obs/raw.parquet'); print(d.shape,d.STATION.nunique()); print(d.groupby(d.DATE.str[:7]).STATION.agg(['size','nunique']))
for c in ['pres_wx_MW1','pres_wx_AU1','pres_wx_AW1','temperature_Report_Type']: print(d[c].value_counts().head(25).to_dict())
