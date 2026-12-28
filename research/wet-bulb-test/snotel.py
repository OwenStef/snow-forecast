import json,urllib.request,urllib.parse,concurrent.futures as cf,pandas as pd,time
A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/'
def get(u):
    for t in range(4):
        try: return json.load(urllib.request.urlopen(u,timeout=120))
        except Exception as e: err=e; time.sleep(3)
    raise err
s=[x for x in get(A+'stations?stationTriplets=*:*:SNTL&activeOnly=true') if x['stateCode'] in 'WA OR CA ID NV UT AZ MT WY CO NM SD'.split()]
pd.DataFrame(s).drop(columns='associatedHucs').to_csv('doc/snotel.csv',index=False); print(len(s))
j=[([x['stationTriplet'] for x in s[i:i+40]],a,b) for i in range(0,len(s),40) for a,b in(('2024-09-30','2025-05-31'),('2025-09-30','2026-05-31'),('2026-09-30','2026-12-27'))]
def f(a):
    q=urllib.parse.urlencode(dict(stationTriplets=','.join(a[0]),elements='WTEQ,PREC,TAVG,TMAX,TMIN,SNWD',duration='DAILY',beginDate=a[1],endDate=a[2]))
    return [(x['stationTriplet'],e['stationElement']['elementCode'],v['date'][:10],v.get('value')) for x in get(A+'data?'+q) for e in x['data'] for v in e['values']]
with cf.ThreadPoolExecutor(4) as ex: r=[y for x in ex.map(f,j) for y in x]
d=pd.DataFrame(r,columns=['st','el','date','v']).drop_duplicates(['st','el','date']).pivot(index=['st','date'],columns='el',values='v').reset_index(); d.to_parquet('obs/snotel.parquet'); print(d.shape,d.describe())
