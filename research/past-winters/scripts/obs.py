# measured snow and water for winters 2020-21 to 2022-23: SNOTEL, NOAA daily records, British Columbia's snow stations
import json,urllib.request,urllib.parse,concurrent.futures as cf,pandas as pd,numpy as np,time,io,requests,os
A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/'
def get(u):
    for t in range(5):
        try: return json.load(urllib.request.urlopen(u,timeout=180))
        except Exception as e: err=e; time.sleep(3)
    raise err
def snotel():
    s=get(A+'stations?stationTriplets=*:*:SNTL&activeOnly=false'); s=[x for x in s if x['endDate']>'2023-05-10' and x['beginDate']<'2020-10-15']; print(len(s),'snotel')
    j=[([x['stationTriplet'] for x in s[i:i+40]],a,b) for i in range(0,len(s),40) for a,b in(('2020-10-30','2021-05-12'),('2021-10-30','2022-05-12'),('2022-10-30','2023-05-12'))]
    def f(a):
        q=urllib.parse.urlencode(dict(stationTriplets=','.join(a[0]),elements='WTEQ,PREC',duration='DAILY',beginDate=a[1],endDate=a[2]))
        return [(x['stationTriplet'],e['stationElement']['elementCode'],v['date'][:10],v.get('value')) for x in get(A+'data?'+q) for e in x['data'] for v in e['values']]
    with cf.ThreadPoolExecutor(4) as ex: r=[y for x in ex.map(f,j) for y in x]
    d=pd.DataFrame(r,columns=['id','el','date','v']).drop_duplicates(['id','el','date']).pivot(index=['id','date'],columns='el',values='v').reset_index(); d['date']=pd.to_datetime(d.date)
    st=pd.DataFrame([dict(id=x['stationTriplet'],lat=x['latitude'],lon=x['longitude'],elev=x['elevation']*.3048,net='SNTL') for x in s]); return st,d
def ghcn():
    c=[(0,11),(12,20),(21,30),(31,37)]; b=requests.get('https://noaa-ghcn-pds.s3.amazonaws.com/ghcnd-stations.txt').text; st=pd.read_fwf(io.StringIO(b),colspecs=c,names=['id','lat','lon','elev'],header=None)
    pl=pd.DataFrame(json.load(open('places.json'))); st=st[(st.elev>-900)&st.lat.between(30,62)&st.lon.between(-141,-100)&st.id.str[:2].isin(['US','CA'])]
    v=lambda a,b:np.stack([np.cos(np.radians(a))*np.cos(np.radians(b)),np.cos(np.radians(a))*np.sin(np.radians(b)),np.sin(np.radians(a))],-1)
    q=pl[pl.west|(pl.region=='canada-bc')]; D=6371*np.arccos(np.clip(v(st.lat,st.lon)@v(q.lat,q.lon).T,-1,1)); st['km']=D.min(1); st['region']=q.region.values[D.argmin(1)]
    st=st[((st.id.str[:2]=='US')&(st.km<=30))|((st.id.str[:2]=='CA')&(st.km<=80)&(st.region=='canada-bc'))]; ids=set(st.id); o=[]
    for y in(2020,2021,2022,2023):
        f=f'raw/{y}.csv.gz'
        if not os.path.exists(f): open(f,'wb').write(requests.get(f'https://noaa-ghcn-pds.s3.amazonaws.com/csv.gz/by_year/{y}.csv.gz').content)
        for c in pd.read_csv(f,header=None,skiprows=1,names=['id','date','el','v','m','q','s','t'],usecols=['id','date','el','v','q','t'],dtype={'q':str,'t':str,'el':str,'id':str,'date':str},chunksize=4000000):
            c=c[c.el.isin(['PRCP','SNOW'])&c.id.isin(ids)&c.q.isna()]; o.append(c)
    d=pd.concat(o); d['v']=d.v.astype(float); d['date']=pd.to_datetime(d.date); st['net']=st.id.str[:2].map({'US':'GHCN','CA':'GHCN-CA'}); return st.drop(columns=['km']),d
def bc(): # hourly running total of precipitation. Days run from 06Z to 06Z, like the forecasts
    for f,u in(('raw/pc.csv','PC_Archive.csv'),):
        if not os.path.exists(f): open(f,'wb').write(requests.get('https://www.env.gov.bc.ca/wsd/data_searches/snow/asws/data/'+u).content)
    d=pd.read_csv('raw/pc.csv',encoding='utf-8-sig'); d=d[(d.iloc[:,0]>='2020-10-30')&(d.iloc[:,0]<='2023-05-12')]; d.columns=['t']+[c.split(' ')[0] for c in d.columns[1:]]; d['t']=pd.to_datetime(d.t); d=d[d.t.dt.hour==6].melt('t',var_name='id',value_name='PREC').dropna(); d['date']=d.t.dt.normalize()
    j=json.load(open('obs/asws.json'))['features']; st=pd.DataFrame([dict(id=x['properties']['LOCATION_ID'],lat=x['properties']['LATITUDE'],lon=x['properties']['LONGITUDE'],elev=x['properties']['ELEVATION'],net='ASWS',region='canada-bc') for x in j]); return st[st.id.isin(d.id)],d.drop(columns='t')
if __name__=='__main__':
    a,ad=snotel(); ad.to_parquet('obs/snotel.parquet'); c,cd=bc(); cd.to_parquet('obs/bc.parquet'); b,bd=ghcn(); bd.to_parquet('obs/ghcn.parquet')
    n=bd[bd.date.dt.month.isin([11,12,1,2,3,4])].groupby(['id','el']).size().unstack(fill_value=0); b=b[b.id.isin(n.index[(n.PRCP>=150)|(n.SNOW>=150)])]
    p=pd.concat([a,b,c]).reset_index(drop=True); p.to_csv('points.csv',index=False); print(p.groupby(['net']).size())
