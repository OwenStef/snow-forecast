import pandas as pd,numpy as np,json,urllib.request,time,os,io,sys
from concurrent.futures import ThreadPoolExecutor
F='/mnt/project-files/';C=sys.argv[1]
s=pd.read_csv(F+'terrain-wind/wind-station-terrain.csv').iloc[:,:18];s=s[(s.below1000>=.8)&(s.below5000>=.8)].reset_index(drop=True)
d=pd.read_csv(F+'wind-snow/pits-wind-loading.csv');lk=json.load(open(F+'pit-model/locked.json'))['pits'];ids={str(x.get('id') if isinstance(x,dict) else x) for x in lk};assert not d.id.astype(str).isin(ids).any()
d.date=pd.to_datetime(d.date);d['win']=d.date.dt.year+(d.date.dt.month>6);d['az']=d.aspect.map(dict(zip('N NE E SE S SW W NW'.split(),range(0,360,45))))
d=d[d.az.notna()&(d.slope>=20)&d.date.dt.month.isin([12,1,2,3,4])&(d.win>=2014)&d.lat.between(31,49.5)&d.lon.between(-125,-102)]
r=np.radians
def km(a,b,c,e):return 12742*np.arcsin(np.sqrt(np.sin(r(c-a)/2)**2+np.cos(r(a))*np.cos(r(c))*np.sin(r(e-b)/2)**2))
D=km(d.lat.values[:,None],d.lon.values[:,None],s.lat.values,s.lon.values);d=d[D.min(1)<=25].copy();D=D[D.min(1)<=25]
d['pl']=d.lat.round(1).astype(str)+','+d.lon.round(1).astype(str);d['near']=[';'.join(f'{s.id[j]}:{x[j]:.1f}' for j in np.argsort(x) if x[j]<=25) for x in D]
d.to_csv(C+'/ridge-pits.csv',index=False);need={}
for p in d.itertuples():
    for q in p.near.split(';'):need.setdefault((q.split(':')[0],p.win),[]).append(p.date)
net=s.set_index('id').net;J=[(net[i],i,w,min(x)-pd.Timedelta(days=4),max(x)+pd.Timedelta(days=1)) for (i,w),x in need.items()];print('pits',len(d),'stations',len({j[1] for j in J}),'station-winters',len(J),{n:sum(j[0]==n for j in J) for n in {j[0] for j in J}})
def st(j):
    n,i,w,a,b=j;f=f'{C}/st/{i}_{w}.csv'
    if os.path.exists(f):return 0
    I='https://mesonet.agron.iastate.edu/cgi-bin/request/'
    if n.endswith('DCP'):u=f'{I}hads.py?network={n}&stations={i}&sts={a:%Y-%m-%d}T00:00Z&ets={b:%Y-%m-%d}T23:00Z&what=dl&delim=comma'
    elif n.endswith('RWIS'):u=f'{I}rwis.py?network={n}&stations={i}&sts={a:%Y-%m-%d}T00:00Z&ets={b:%Y-%m-%d}T23:00Z&vars=sknt,drct,gust&what=txt&tz=UTC'
    else:u=f'{I}asos.py?data=sknt&data=drct&data=gust&tz=Etc/UTC&format=onlycomma&latlon=no&missing=empty&trace=empty&year1={a.year}&month1={a.month}&day1={a.day}&year2={b.year}&month2={b.month}&day2={b.day}&report_type=3&report_type=4&station={i}'
    for t in range(3):
        try:open(f,'w').write(urllib.request.urlopen(u,timeout=90).read().decode());return 1
        except Exception as e:err=repr(e)[:80];time.sleep(3+5*t)
    print('failed',i,w,err);return 0
def om(p):
    f=f'{C}/om2/{p.id}.json'
    if os.path.exists(f):return
    u=f'https://archive-api.open-meteo.com/v1/archive?latitude={p.lat}&longitude={p.lon}&start_date={(p.date-pd.Timedelta(days=3)).date()}&end_date={p.date.date()}&hourly=wind_speed_10m,wind_direction_10m,temperature_2m,snowfall&timezone=auto&wind_speed_unit=mph'
    for k in range(4):
        try:json.dump(json.load(urllib.request.urlopen(u,timeout=40)),open(f,'w'));return
        except Exception as e:time.sleep(20 if '429' in str(e) else 3)
    print('om failed',p.id)
t=time.time()
with ThreadPoolExecutor(5) as a,ThreadPoolExecutor(6) as b:
    x=[a.submit(st,j) for j in J];y=[b.submit(om,p) for p in d.itertuples()];[z.result() for z in x];print('stations',round(time.time()-t));[z.result() for z in y];print('all',round(time.time()-t))
