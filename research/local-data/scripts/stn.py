import csv,io,json,urllib.request,urllib.parse
from concurrent.futures import ThreadPoolExecutor
D=[f'{y}-{d}' for y in(2024,2025,2026) for d in('01-01','02-01','03-01','04-01')]; get=lambda u:urllib.request.urlopen(u,timeout=60).read().decode('utf-8-sig')
def ch(s):
    try: r=list(csv.DictReader(io.StringIO(get(f"https://measurement-data.slf.ch/study-plot/data/by_station/{s['station_code']}.csv"))))
    except Exception: return
    return dict(id='CH_'+s['station_code'],k='hs',lat=float(s['lat']),lon=float(s['lon']),el=float(s['elevation']),obs={x['measure_date'][:10]:float(x['HS']) for x in r if x['measure_date'][:10] in D and x.get('HS')})
def se(s):
    try: t=get(f"https://opendata-download-metobs.smhi.se/api/version/1.0/parameter/8/station/{s['id']}/period/corrected-archive/data.csv").splitlines()
    except Exception: return
    return dict(id=f"SE_{s['id']}",k='hs',lat=s['latitude'],lon=s['longitude'],el=s['height'],obs={q[0]:100*float(q[2]) for l in t for q in [l.split(';')] if q[0] in D and len(q)>2 and q[2]})
A=[p for p in json.load(open('N.json')) if ':AK:' in p['id']]
u='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'+urllib.parse.urlencode(dict(stationTriplets=','.join(p['id'] for p in A),elements='WTEQ',duration='DAILY',beginDate='2023-12-01',endDate='2026-04-02')); W={r['stationTriplet']:{v['date'][:10]:v['value']*25.4 for e in r['data'] for v in e['values'] if v.get('value') is not None and v['date'][:10] in D} for r in json.loads(get(u))}
with ThreadPoolExecutor(6) as p: R=list(p.map(ch,csv.DictReader(io.StringIO(get('https://measurement-data.slf.ch/study-plot/stations.csv')))))+list(p.map(se,json.load(open('smhi.json'))))
R+=[dict(id='AK_'+p['id'].replace(':','_'),k='swe',lat=p['lat'],lon=p['lon'],el=p['el'],obs=W.get(p['id'],{})) for p in A]
R=[r for r in R if r and r['obs']]; json.dump(R,open('stn.json','w')); import collections as C
print(C.Counter(r['id'][:2] for r in R),C.Counter((r['id'][:2],d[:4]) for r in R for d in r['obs']))
