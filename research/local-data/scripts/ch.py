import csv,io,json,urllib.request,datetime as dt
from concurrent.futures import ThreadPoolExecutor
B='https://measurement-data.slf.ch/study-plot/'
g=lambda u:urllib.request.urlopen(B+u,timeout=60).read().decode()
S=list(csv.DictReader(io.StringIO(g('stations.csv')))); print(S[0])
def one(s):
    try: r=list(csv.DictReader(io.StringIO(g(f"data/by_station/{s['station_code']}.csv"))))
    except Exception as e: return None
    o={}
    for x in r:
        d=x['measure_date'][:10]
        if '2020-11-30'<=d<='2022-03-02': o[d]=[x.get('HS'),x.get('HN_1D'),x.get('HNW_1D')]
    return dict(id=s['station_code'],lat=float(s['lat']),lon=float(s['lon']),el=float(s['elevation']),d=o) if len(o)>150 else None
with ThreadPoolExecutor(6) as p: R=[x for x in p.map(one,S) if x]
json.dump(R,open('ch/P.json','w')); print(len(S),len(R),list(R[0]['d'].items())[40:43])
