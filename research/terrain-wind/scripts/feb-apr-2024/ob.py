import pandas as pd,requests,io,time
from concurrent.futures import ThreadPoolExecutor as T
p=pd.read_csv('points.csv'); s=p[p.src=='SNTL'].id.tolist()
def f(c):
    r=requests.get('https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data',params=dict(stationTriplets=','.join(c),elements='TMAX,TMIN',duration='DAILY',beginDate='2024-02-01',endDate='2024-05-02'),timeout=180); r.raise_for_status(); o=[]
    for x in r.json():
        for e in x['data']: o+=[(x['stationTriplet'],v['date'][:10],e['stationElement']['elementCode'],v.get('value')) for v in e['values']]
    return o
with T(4) as ex: R=sum(ex.map(f,[s[i:i+40] for i in range(0,len(s),40)]),[])
d=pd.DataFrame(R,columns=['st','date','e','v']).pivot_table(index=['st','date'],columns='e',values='v').reset_index(); print('snotel',len(d),d.st.nunique()); d.to_parquet('obs/sn.parquet')
O=[]
for n in p.net.dropna().unique():
    for k in range(4):
        r=requests.get('https://mesonet.agron.iastate.edu/cgi-bin/request/daily.py',params=dict(network=n,stations='_ALL',sts='2024-02-01',ets='2024-05-02',var='max_temp_f,min_temp_f',format='csv',na='blank'),timeout=300)
        if r.ok and r.text.startswith('station'): O.append(pd.read_csv(io.StringIO(r.text))); break
        time.sleep(5*(k+1))
    else: print('failed',n,r.status_code,r.text[:80])
    time.sleep(1)
d=pd.concat(O); d=d[d.station.isin(p.id)]; print('iem',len(d),d.station.nunique()); d.to_parquet('obs/ie.parquet')
