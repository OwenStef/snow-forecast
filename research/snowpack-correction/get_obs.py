# Downloads all measurements for START..END (awdb.pkl and dl/ghcn.csv).
import os,csv,gzip,io,requests,pandas as pd
from concurrent.futures import ThreadPoolExecutor
from omr import _s
START=os.environ['START'];END=os.environ['END'];a0=str(pd.Timestamp(START)-pd.Timedelta(days=2))[:10];a1=str(pd.Timestamp(END)+pd.Timedelta(days=12))[:10]
os.makedirs('dl',exist_ok=True); P=pd.read_pickle('P.pkl'); ids=P[P.src=='awdb'].id.tolist(); gid=set(P[P.src=='ghcn'].id)
def g(c): return requests.get('https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data',params=dict(stationTriplets=','.join(c),elements='PREC,WTEQ,SNWD',duration='DAILY',beginDate=a0,endDate=a1),timeout=110).json()
rows=[]
with ThreadPoolExecutor(3) as e:
  for j in e.map(g,[ids[i:i+40] for i in range(0,len(ids),40)]):
    for s in j:
      for el in s['data']:
        for v in el['values']: rows.append((s['stationTriplet'],el['stationElement']['elementCode'],el['stationElement']['storedUnitCode'],v['date'],v.get('value')))
pd.DataFrame(rows,columns='id el unit date v'.split()).to_pickle('awdb.pkl'); n=0
with open('dl/ghcn.csv','w') as f:
  for y in range(int(a0[:4]),int(a1[:4])+1):
    r=_s.get(f'https://noaa-ghcn-pds.s3.amazonaws.com/csv.gz/by_year/{y}.csv.gz',timeout=300)
    if r.status_code!=200: continue
    for l in gzip.open(io.BytesIO(r.content),'rt'):
      p=l.split(',',3)
      if p[0] in gid and p[2] in('PRCP','SNOW') and a0.replace('-','')<=p[1]<=a1.replace('-',''): f.write(l); n+=1
print('awdb rows',len(rows),'gauge rows',n)
