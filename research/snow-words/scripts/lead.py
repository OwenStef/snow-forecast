import sys,asyncio,json,urllib.request,numpy as np,pandas as pd,fsspec,omfiles
sys.argv=['x','ecmwf_ifs025'];src=open('/tmp/w/py/fetch.py').read().replace('asyncio.run(main(sys.argv[1]))','');exec(src)
o=pd.read_parquet('feat.parquet');o=o[(o.w==2027)].reset_index(drop=True);p=pd.read_csv('points.csv').set_index('id').loc[o.id]
end=((pd.to_datetime(o.date.astype(str)).values.astype('datetime64[s]').astype('int64')//3600)+(o.time.str[:2].astype(int)-o.tz).astype(int).values)
z=np.load('fc/ecmwf_ifs025.npz');E=dict(zip(pd.read_csv('points.csv').id,z['E']));e=np.array([E[i] for i in o.id])
y=np.rint((p.lat.values+90)/.25).astype(int);x=np.rint((p.lon.values+180)/.25).astype(int)
async def go():
    fs=fsspec.filesystem('s3',anon=True,asynchronous=True,client_kwargs={'region_name':'us-west-2'});await fs.set_session();sem=asyncio.Semaphore(32);C={}
    async def rd(day):
        d=pd.Timestamp(day,unit='D');b=f'openmeteo/data_run/ecmwf_ifs025/{d:%Y/%m/%d}/0000Z/'
        try:
            m=json.loads(await fs._cat_file(b+'meta.json'));tt=[pd.Timestamp(q).timestamp()//3600 for q in m['valid_times']]
            C[day]=(np.array(tt),*[await omfiles.OmFileReaderAsync.from_fsspec(fs,b+v+'.om') for v in('temperature_2m','precipitation')])
        except Exception as ex:C[day]=None;print(day,repr(ex)[:80])
    days=sorted({int(h//24)-1-L for h in end for L in(0,2,4)});await asyncio.gather(*[rd(d) for d in days]);print(len(days),sum(v is not None for v in C.values()))
    async def one(i,L):
        c=C[int(end[i]//24)-1-L]
        if c is None:return np.nan,np.nan
        async with sem:T,P=[(await r.read_array((slice(y[i],y[i]+1),slice(x[i],x[i]+1),slice(None)))).ravel() for r in c[1:]]
        tt=c[0];h=np.arange(end[i]-23,end[i]+1);k=np.clip(np.searchsorted(tt,h),1,len(tt)-1);pp=P[k]/(tt[k]-tt[k-1]);t=np.interp(h,tt,T)-.0065*(p.elev.values[i]-max(e[i],0));s=np.clip((2.5-t)/2,0,1);w=pp*s
        return ((w*t).sum()/w.sum(),(w/25.4*np.clip(10-.55*t,8,18)).sum()) if w.sum()>0 else (np.nan,0)
    for L in(0,2,4):
        r=np.array(await asyncio.gather(*[one(i,L) for i in range(len(o))]));o[f't{L}'],o[f's{L}']=r.T
asyncio.run(go());o.to_parquet('lead.parquet')
v=o[o.ratio.between(2,60)]
for L in(0,2,4):
    q=v[(v[f's{L}']>=1)&v[f't{L}'].notna()];t=q[f't{L}'];d=(t-q.t).abs().mean()
    for r in(True,):
        a,m1,m2,b=[q[k].ratio for k in(t>0,(t<=0)&(t>-3),(t<=-3)&(t>=-6),t<-6)];print(f'{L+1} days out n',len(q),'diff C',round(d,1),'wet',len(a),'denser',round((a<12).mean(),2),'light',round((a>15).mean(),2),'| medians',[round(s.median(),1) for s in(a,m1,m2,b)],'| light n',len(b),'lighter',round((b>=12).mean(),2),'heavy',round((b<9).mean(),2))
