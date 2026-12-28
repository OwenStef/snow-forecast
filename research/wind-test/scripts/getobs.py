import pandas as pd,urllib.request,io,concurrent.futures as cf,os
c=pd.read_csv('cand.csv'); W=[('2026-09-25','2026-10-26'),('2026-10-26','2026-11-26'),('2026-11-26','2026-12-28')]
J=[]
for n,g in c.groupby('net'):
    ids=list(g.id); k=40
    for i in range(0,len(ids),k):
        for a,b in W: J.append((n,ids[i:i+k],a,b))
def f(j):
    n,ids,a,b=j; s=''.join('&stations='+x for x in ids); I='https://mesonet.agron.iastate.edu/cgi-bin/request/'
    if n.endswith('DCP'): u=f'{I}hads.py?network={n}{s}&sts={a}T00:00Z&ets={b}T00:00Z&what=dl&delim=comma'
    elif n.endswith('RWIS'): u=f'{I}rwis.py?network={n}{s}&sts={a}T00:00Z&ets={b}T00:00Z&vars=sknt,gust&what=txt&tz=UTC'
    else:
        ids=[x if len(x)==4 else x for x in ids]; y0,m0,d0=a.split('-');y1,m1,d1=b.split('-')
        u=f'{I}asos.py?data=sknt&data=gust&data=peak_wind_gust&tz=Etc/UTC&format=onlycomma&latlon=no&missing=empty&trace=empty&year1={y0}&month1={m0}&day1={d0}&year2={y1}&month2={m1}&day2={d1}&report_type=3&report_type=4'+''.join('&station='+x for x in ids)
    for t in range(3):
        try:
            d=pd.read_csv(io.StringIO(urllib.request.urlopen(u,timeout=170).read().decode()),low_memory=False)
            if n.endswith('DCP'): d=d[['station','utc_valid']+[x for x in d.columns if x[:2] in('UP','UG','US')]].dropna(how='all',subset=[x for x in d.columns if x[0]=='U' and x!='utc_valid' and x[:2] in('UP','UG','US')])
            return n,d
        except Exception as e: err=repr(e)[:80]
    print(n,len(ids),a,err); return n,None
R={}
with cf.ThreadPoolExecutor(5) as e:
    for n,d in e.map(f,J):
        if d is not None and len(d): R.setdefault(n,[]).append(d)
for n,l in R.items():
    d=pd.concat(l); d.to_csv(f'obs/{n}.csv',index=False); print(n,d.shape,d.iloc[:,0].nunique(),[x for x in d.columns][2:])
