# hourly SNOTEL precipitation and snow water for western and Alaskan stations
import requests,pandas as pd,time
from concurrent.futures import ThreadPoolExecutor
S=pd.read_pickle('S.pkl');W=['tahoe','california','northwest','idaho','utah','colorado','rockies','southwest','alaska']
ids=S[(S.src=='awdb')&S.region.isin(W)].id.tolist();mon=[('2026-09-22','2026-10-15'),('2026-10-15','2026-11-08'),('2026-11-08','2026-12-01'),('2026-12-01','2026-12-26')]
def g(a):
    c,(b,e)=a
    for t in range(4):
        try:
            r=requests.get('https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data',params=dict(stationTriplets=','.join(c),elements='PREC',duration='HOURLY',beginDate=b+' 00:00',endDate=e+' 00:00'),timeout=100);r.raise_for_status()
            return [(s['stationTriplet'],v['date'],v.get('value')) for s in r.json() for el in s['data'] for v in el['values']]
        except Exception as x:err=x;time.sleep(3)
    print('fail',b,err);return []
with ThreadPoolExecutor(3) as e:R=sum(e.map(g,[(ids[i:i+40],m) for i in range(0,len(ids),40) for m in mon]),[])
pd.DataFrame(R,columns='id date v'.split()).drop_duplicates(['id','date']).to_pickle('hourly.pkl');print(len(R),'rows')
