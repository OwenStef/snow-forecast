import json,numpy as np,pandas as pd
R=json.load(open('regions.json')); A=[dict(r,region=g['id'],tz=g['tz']) for g in R for r in g['resorts']]
def mi(a,b,c,d): return np.hypot(a-c,(b-d)*np.cos(np.radians(a)))*69
al=np.array([a['lat'] for a in A]); ao=np.array([a['lon'] for a in A])
S=[]
st=[s for s in json.load(open('dl/st.json')) if s['networkCode'] in('SNTL','SNTLT','MSNT')]
for s in st:
    d=mi(s['latitude'],s['longitude'],al,ao); i=d.argmin()
    if d[i]<=25 or s['stationTriplet']=='637:ID:SNTL': S.append(dict(id=s['stationTriplet'],src='awdb',name=s['name'],lat=s['latitude'],lon=s['longitude'],elev=s['elevation']*.3048,region=A[i]['region'],area=A[i]['name'],dist=float(d[i]),tz=s.get('dataTimeZone')))
g=pd.read_csv('dl/ghcn.csv',header=None,names='id date el v m q s t'.split(),dtype={'id':str,'q':str,'t':str,'m':str,'s':str})
g=g[g.q.isna()]
n=g.pivot_table(index='id',columns='el',values='v',aggfunc='count').fillna(0)
print('last',g.date.max(), g.groupby('date').size().tail(6))
rows=[]
for l in open('dl/ghcnd-stations.txt'):
    if l[:11] in n.index: rows.append((l[:11],float(l[12:20]),float(l[21:30]),float(l[31:37]),l[38:71].strip()))
print('obs time present', g[g.id.str.startswith('US')&(g.el=='PRCP')].t.notna().mean())
for id,la,lo,el,nm in rows:
    if id[:3]=='USS': continue
    c=n.loc[id]
    if c.get('PRCP',0)<55: continue
    d=mi(la,lo,al,ao); i=d.argmin()
    if d[i]<=25: S.append(dict(id=id,src='ghcn',name=nm,lat=la,lon=lo,elev=el,region=A[i]['region'],area=A[i]['name'],dist=float(d[i]),tz=None,nsnow=int(c.get('SNOW',0)),np=int(c.PRCP)))
d=pd.DataFrame(S); print(d.groupby(['region','src']).size().unstack().fillna(0).reindex([g['id'] for g in R])); print(d.src.value_counts()); print(d[d.src=='ghcn'].groupby('region').nsnow.apply(lambda x:(x>30).sum()))
print(d[d.src=='ghcn'].id.str[:3].value_counts())
d.to_json('cand.json',orient='records')
