import json,subprocess,io,urllib.request,urllib.parse,pandas as pd,concurrent.futures as cf
R='/home/user/ref/andrewnakas__powderbench'
g=lambda f:subprocess.run(['git','-C',R,'show','HEAD:'+f],capture_output=True).stdout
A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/'
get=lambda u:json.load(urllib.request.urlopen(u,timeout=100))
st=json.loads(g('data/rounds/stations/2026-12-20/round.json')); print({k:(v if not isinstance(v,(list,dict)) else len(v)) for k,v in st.items()})
s=pd.DataFrame(get(A+'stations?stationTriplets=*:*:SNTL&activeOnly=true')); s=s[~s.stationTriplet.str.contains(':AK:')]
allst=set(st['stations'])|set(st.get('network_stations',st.get('stations_full',[]))or[]); clim=pd.read_csv(io.BytesIO(g('data/submissions/stations/2026-12-20/baseline-climatology.csv'))); allst|=set(clim.station_id)
s=s[s.stationTriplet.isin(allst)]; p=pd.DataFrame(dict(id=s.stationTriplet,lat=s.latitude,lon=s.longitude,elev=s.elevation*.3048,tz=s.dataTimeZone,feat=s.stationTriplet.isin(st['stations']))).reset_index(drop=True); p.to_csv('points.csv',index=False); print(len(p),p.feat.sum(),p.tz.value_counts().to_dict())
ids=list(p.id)
def f(l):
    q=urllib.parse.urlencode(dict(stationTriplets=','.join(l),elements='WTEQ,SNWD',duration='DAILY',beginDate='2026-11-19',endDate='2026-12-27',periodRef='END'))
    return [(x['stationTriplet'],e['stationElement']['elementCode'],v['date'][:10],v.get('value')) for x in get(A+'data?'+q) for e in x['data'] for v in e['values']]
with cf.ThreadPoolExecutor(4) as ex: r=[y for x in ex.map(f,[ids[i:i+40] for i in range(0,len(ids),40)]) for y in x]
d=pd.DataFrame(r,columns=['station_id','el','date','v']).drop_duplicates(['station_id','el','date']).pivot(index=['station_id','date'],columns='el',values='v').reset_index(); d.to_csv('obs.csv',index=False); print(d.shape,d.date.max())
