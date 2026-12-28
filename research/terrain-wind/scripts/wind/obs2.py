import pandas as pd,urllib.request,io,concurrent.futures as cf,os,time,glob
c=pd.read_csv('big/points.csv')
P=[('w',a,b) for a,b in[('2025-12-01','2026-01-01'),('2026-01-01','2026-02-01'),('2026-02-01','2026-03-01'),('2026-03-01','2026-04-01')]]+[('f',a,b) for a,b in[('2026-09-26','2026-10-27'),('2026-10-27','2026-11-27'),('2026-11-27','2026-12-28')]]
J=[]
for n,g in c.groupby('net'):
    ids=list(g.id); k=25
    for i in range(0,len(ids),k): J+=[(n,i,ids[i:i+k],*p) for p in P]
def f(j):
    n,i,ids,s,a,b=j; out=f'obs{s}/{n}_{i}_{a}.parquet'
    if os.path.exists(out): return 0
    q=''.join('&stations='+x for x in ids); I='https://mesonet.agron.iastate.edu/cgi-bin/request/'
    if n.endswith('DCP'): u=f'{I}hads.py?network={n}{q}&sts={a}T00:00Z&ets={b}T12:00Z&what=dl&delim=comma'
    elif n.endswith('RWIS'): u=f'{I}rwis.py?network={n}{q}&sts={a}T00:00Z&ets={b}T12:00Z&vars=sknt,gust&what=txt&tz=UTC'
    else:
        y0,m0,d0=a.split('-');y1,m1,d1=b.split('-'); u=f'{I}asos.py?data=sknt&data=gust&data=peak_wind_gust&tz=Etc/UTC&format=onlycomma&latlon=no&missing=empty&trace=empty&year1={y0}&month1={m0}&day1={d0}&year2={y1}&month2={m1}&day2={int(d1)+1}&report_type=3&report_type=4'+''.join('&station='+x for x in ids)
    for t in range(4):
        try:
            d=pd.read_csv(io.StringIO(urllib.request.urlopen(u,timeout=170).read().decode()),low_memory=False); t0=pd.to_datetime(d[d.columns[1]])
            if n.endswith('DCP'): g=d[[x for x in d.columns if x[:2] in('UP','UG')]].apply(pd.to_numeric,errors='coerce').max(axis=1); inst=0
            elif n.endswith('RWIS'): g=pd.to_numeric(d.gust,errors='coerce')*1.15078; inst=1
            else: g=d[['gust','sknt','peak_wind_gust']].apply(pd.to_numeric,errors='coerce').max(axis=1)*1.15078; inst=1
            pd.DataFrame({'id':d.station,'t':t0,'g':g.astype(float),'inst':inst}).dropna().to_parquet(out); return 0
        except Exception as e: err=repr(e)[:90]; time.sleep(5*(t+1))
    print(n,i,a,err,flush=True); return 1
t0=time.time()
with cf.ThreadPoolExecutor(4) as e:
    r=[]
    for k,x in enumerate(e.map(f,J)):
        r.append(x)
        if k%50==0: print(k,len(J),round(time.time()-t0),flush=True)
print('failed',sum(r),'of',len(J))
