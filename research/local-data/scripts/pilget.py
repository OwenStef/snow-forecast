import json,re,sys
src=open('bcsharp.py').read(); a=src.index("r=csv.reader"); b=src.index("rd={};lk="); 
new='''
A=[f for f in json.load(open('bc/asws.json'))['features']]; pr=lambda f:f['properties']
r=csv.reader(open('bc/SW_DailyArchive.csv',encoding='utf-8-sig')); h=[x.split(' ')[0] for x in next(r)]; ob=collections.defaultdict(dict)
for q in r:
    d=q[0][:10]
    if '2023-10-01'<=d<='2026-04-10':
        for k,v in zip(h[1:],q[1:]):
            if v: ob[k][d]=float(v)
P=[dict(id=pr(f)['LOCATION_ID'],lat=f['geometry']['coordinates'][1],lon=f['geometry']['coordinates'][0],el=float(pr(f)['ELEVATION']),obs=ob[pr(f)['LOCATION_ID']]) for f in A if len(ob.get(pr(f)['LOCATION_ID'],{}))>100 and pr(f).get('ELEVATION')]
json.dump(P,open('bc/PIL.json','w'))
'''
s=(src[:a]+new+src[b:]).replace("sh/{m}","shp/{m}"); open('pilget_.py','w').write(s)
