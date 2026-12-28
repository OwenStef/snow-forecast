import csv,json,datetime as dt,collections
f=lambda n:{x['properties']['LOCATION_ID']:x['properties'] for x in json.load(open(f'bc/{n}.json'))['features']}
A,M=f('asws'),f('mss'); D0=dt.date(2020,10,1); ND=525
def rd(fn,daily):
    out=collections.defaultdict(dict)
    with open(fn,encoding='utf-8-sig') as h:
        r=csv.reader(h); head=[x.split(' ')[0] for x in next(r)]
        for row in r:
            if not '2020-10-01'<=row[0][:10]<='2022-03-12': continue
            if not daily and row[0][11:13]!='08': continue   # midnight Pacific
            d=row[0][:10]
            for k,v in zip(head[1:],row[1:]):
                if v.strip(): out[k][d]=float(v)
    return out
PC=rd('bc/PC_Archive.csv',False); SW=rd('bc/SWd.csv',True); print(len(PC),len(SW),sum(k in A for k in PC),sum(k in A for k in SW))
N=[dict(id=k,lat=A[k]['LATITUDE'],lon=A[k]['LONGITUDE'],el=A[k]['ELEVATION'],pc=PC.get(k,{}),sw=SW.get(k,{})) for k in A if k in PC or k in SW]
obs=collections.defaultdict(dict)
r=csv.reader(open('bc/all.csv',encoding='utf-8-sig')); next(r)
for q in r:
    d=q[3].replace('/','-')
    if d[:4] in('2021','2022') and '01-20'<=d[5:]<='03-08' and q[5].strip() and q[1].strip() in M: obs[q[1].strip()][d]=float(q[5])
P=[dict(id=k,lat=M[k]['LATITUDE'],lon=M[k]['LONGITUDE'],el=M[k]['ELEVATION'],obs=v) for k,v in obs.items()]
json.dump(P,open('bc/P.json','w'));json.dump(N,open('bc/N.json','w'));print(len(P),len(N),sum(len(p['obs']) for p in P))
