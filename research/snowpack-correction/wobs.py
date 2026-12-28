# measurements for both winters: SNOTEL daily and the manual gauges
import os,sys,requests,pandas as pd,gzip,io
from concurrent.futures import ThreadPoolExecutor
from omr import _s
P=pd.read_pickle('P.pkl');W=['tahoe','california','northwest','idaho','utah','colorado','rockies','southwest'];P=P[(P.kind=='snow')&P.region.isin(W)]
ids=P[P.src=='awdb'].id.tolist();gid=set(P[P.src=='ghcn'].id)
def g(a):
    c,b,e=a;return requests.get('https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data',params=dict(stationTriplets=','.join(c),elements='PREC,WTEQ,SNWD,TAVG',duration='DAILY',beginDate=b,endDate=e),timeout=110).json()
rows=[];J=[(ids[i:i+40],b,e) for i in range(0,len(ids),40) for b,e in(('2024-09-29','2025-06-01'),('2025-09-29','2026-06-01'),('2026-09-20','2026-12-28'))]
def h(y):
    r=_s.get(f'https://noaa-ghcn-pds.s3.amazonaws.com/csv.gz/by_year/{y}.csv.gz',timeout=300);o=[]
    for l in gzip.open(io.BytesIO(r.content),'rt'):
        p=l.split(',',3)
        if p[0] in gid and p[2] in('PRCP','SNOW','TMAX','TMIN','TOBS'):o.append(l)
    return o
if __name__=='__main__':
    with ThreadPoolExecutor(3) as e:
        for j in e.map(g,J):
            for s in j:
                for el in s['data']:
                    for v in el['values']:rows.append((s['stationTriplet'],el['stationElement']['elementCode'],v['date'],v.get('value')))
    pd.DataFrame(rows,columns='id el date v'.split()).to_pickle('wawdb.pkl')
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(3) as e:
        open('dl/wghcn.csv','w').writelines(sum(e.map(h,(2024,2025,2026)),[]))
    print(len(rows))
