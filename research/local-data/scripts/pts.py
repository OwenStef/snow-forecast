import json,random,collections
S={s['stationTriplet']:s for s in json.load(open('src/awdball.b'))}
C={}
for r in json.load(open('courses.json')):
    d={}
    for e in r['data']:
        if e['stationElement']['elementCode']=='WTEQ':
            for v in e['values']:
                if v.get('value') is not None and v.get('collectionDate') and v.get('flag','') not in('E',) : d[v['collectionDate'][:10]]=v['value']*25.4
    k=[x for x in d if x[5:7] in('01','02','03') and '01-20'<=x[5:]<='03-08']
    if len({x[:4] for x in k})==2 : C[r['stationTriplet']]={x:d[x] for x in k}
random.seed(1); by=collections.defaultdict(list)
for k in sorted(C): by[k.split(':')[1]].append(k)
print({k:len(v) for k,v in by.items()})
pick=[k for st,v in by.items() if st in('CA','AK','MT','ID','CO','OR','BC','WY','WA','NV','AZ','UT','NM','AB','YK') for k in random.sample(v,min(len(v),55))]
P=[dict(id=k,lat=S[k]['latitude'],lon=S[k]['longitude'],el=S[k]['elevation']*.3048,obs=C[k]) for k in pick]
N=[dict(id=k['stationTriplet'],lat=S[k['stationTriplet']]['latitude'],lon=S[k['stationTriplet']]['longitude'],el=S[k['stationTriplet']]['elevation']*.3048) for k in json.load(open('sntl.json')) if len([v for e in k['data'] if e['stationElement']['elementCode']=='PREC' for v in e['values']])>500]
json.dump(P,open('P.json','w'));json.dump(N,open('N.json','w'));print(len(P),len(N),P[0])
