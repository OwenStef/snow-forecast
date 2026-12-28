import json
S={'Spencers Creek':(-36.43,148.35,1800),'Three Mile Dam':(-35.89,148.45,1460)}; D={n:{} for n in S}
for f in(2017,2019,2021,2023):
    for y,v in json.load(open(f'au/{f}.json')).items():
        for q in v['snowyhydro']['level']:
            s=q.get('snow') or []; s=s if isinstance(s,list) else [s]
            for x in s:
                if x.get('-name') in S and x.get('#text'): D[x['-name']][x['-dataTimestamp'][:10]]=float(x['#text'])
P=[]
for n,d in D.items():
    for y in range(2017,2025):
        for m in(7,8,9):
            q=sorted((abs(int(k[8:])-15),k) for k in d if k[:7]==f'{y}-{m:02d}'); 
            if q and q[0][0]<=5: k=q[0][1]; P.append(dict(id=f'au{n[:2]}{k}',t=k+'T12:00',y=y,m=m,S=True,lat=S[n][0],lon=S[n][1],el=S[n][2],asp=0,sl=0.,flat=True,hs=d[k],cell='x',reg='South',c='AU',X=[],L=[]))
print(len(P),[(p['id'],p['hs']) for p in P]); json.dump(P,open('aus.json','w'))
