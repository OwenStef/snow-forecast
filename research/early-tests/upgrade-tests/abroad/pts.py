import json,subprocess,requests,numpy as np,pandas as pd
B='https://measurement-api.slf.ch/public/api/'
for p in(90,60,30,14,7):
    r=requests.get(B+f'imis/daily-snow?period_in_days={p}',timeout=90)
    if r.status_code==200:break
    print(p,r.status_code,r.text[:150])
sl=pd.DataFrame(r.json());print('imis',p,len(sl),sl.measure_date.min(),sl.measure_date.max(),sl.HN_1D.notna().sum())
sp=requests.get(B+'study-plot/stations').json();si=requests.get(B+'imis/stations').json();q=requests.get(B+'study-plot/measurements',timeout=90).json();print('plot',len(q),q[0])
def one(c):
    for p in(90,60,30,14,7):
        r=requests.get(B+f'study-plot/station/{c}/measurements?period_in_days={p}',timeout=60)
        if r.status_code==200:return r.json()
    return []
from concurrent.futures import ThreadPoolExecutor
with ThreadPoolExecutor(3) as e:pl=pd.DataFrame(sum(e.map(one,[x['code'] for x in sp]),[]))
print(pl.shape,pl.columns.tolist(),pl.measure_date.min(),pl.measure_date.max());sl.to_pickle('imis.pkl');pl.to_pickle('plot.pkl')
rows=[dict(id='P'+x['code'],lat=x['lat'],lon=x['lon'],elev=x['elevation'],name=x['label'],net='slfplot') for x in sp]+[dict(id='I'+x['code'],lat=x['lat'],lon=x['lon'],elev=x['elevation'],name=x['label'],net='imis') for x in si if x['type']=='SNOW_FLAT']
g=pd.read_pickle('geo.pkl');k=g[g.shneu_manu.notna()].groupby('station').size();gs=pd.read_pickle('geo_st.pkl');gs=gs[gs.id.isin(k[k>30].index)];rows+=[dict(id=f'A{a}',lat=b,lon=c,elev=d,name=n,net='austria') for a,b,c,d,n in zip(gs.id,gs.lat,gs.lon,gs.altitude,gs['name'])]
j=pd.read_pickle('jma_snow.pkl');p=pd.read_pickle('jma_pts.pkl');p=p[p[1].isin(['a','s'])&(p[14]!=' f_snc')&(p[16]=='9999')];f=p[[3,5,6,7,8,9]].copy();f.columns=['name','a','b','c','d','h'];f[['a','b','c','d','h']]=f[['a','b','c','d','h']].astype(float);f['lat']=f.a+f.b/60;f['lon']=f.c+f.d/60;f=f.drop_duplicates(['name','lat'])
u=j.drop_duplicates('id')[['id','name','pref']].copy();u['n']=u.name.str.replace(r'（.*','',regex=True).str.strip();c=f.name.value_counts();n1=u.n.value_counts();ok=u[u.n.map(c).eq(1)&u.n.map(n1).eq(1)].merge(f,left_on='n',right_on='name');print('japan matched',len(ok),'of',len(u))
rows+=[dict(id='J'+a,lat=b,lon=c_,elev=h,name=n,net='japan') for a,b,c_,h,n in zip(ok.id,ok.lat,ok.lon,ok.h,ok.n)]
P=pd.DataFrame(rows);R=json.loads(subprocess.run(['node','-e',"import('/home/user/snow-forecast/places.mjs').then(m=>console.log(JSON.stringify(m.REGIONS.filter(g=>g.abroad))))"],capture_output=True,text=True).stdout)
A=pd.DataFrame([dict(a=r['name'],lat=r['lat'],lon=r['lon'],mid=r['mid']*.3048,region=g['id']) for g in R for r in g['resorts']])
d=np.hypot((P.lat.values[:,None]-A.lat.values)*69,(P.lon.values[:,None]-A.lon.values)*69*np.cos(np.radians(A.lat.values)));i=d.argmin(1);P['dist']=d.min(1);P['area']=A.a.values[i];P['region']=A.region.values[i];P['mid']=A.mid.values[i];P=P[P.dist<30].reset_index(drop=True);P['kind']='snow';P['src']=P.net;P['rtz']='UTC';P.to_pickle('Pin.pkl');print(P.groupby(['net','region']).agg(n=('id','size'),elev=('elev','median'),areas=('area','nunique'),mid=('mid','median')).to_string())
