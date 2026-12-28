import io,json,subprocess,glob,requests,pandas as pd,concurrent.futures as cf
R='/home/user/ref/andrewnakas__powderbench'; g=lambda f:io.BytesIO(subprocess.run(['git','-C',R,'show','HEAD:'+f],capture_output=True).stdout)
s=pd.concat([pd.read_csv(g(f'data/stations/{f}.csv')) for f in('ghcnd','ghcnd_wide')],ignore_index=True); print(s.columns.tolist())
used=set(json.load(open('subs/data/rounds/observers/2026-12-10/round.json'))['stations']); s=s[s.station_id.isin(used)&~s.station_id.str.contains(':AK:')].drop_duplicates('station_id').reset_index(drop=True); s.to_csv('meta.csv',index=False); print(len(s)); print(s.iloc[0].to_dict())
ids=s.station_id.str.split(':').str[0].tolist(); by=dict(zip(ids,s.station_id))
def f(l):
    for _ in range(6):
        r=requests.get('https://www.ncei.noaa.gov/access/services/data/v1',params=dict(dataset='daily-summaries',stations=','.join(l),dataTypes='SNOW,PRCP',startDate='2026-11-20',endDate='2026-12-27',format='json',units='standard',includeAttributes='true'),timeout=100)
        if r.ok: return r.json()
    raise RuntimeError(r.status_code)
with cf.ThreadPoolExecutor(4) as ex: r=[y for x in ex.map(f,[ids[i:i+50] for i in range(0,len(ids),50)]) for y in x]
o=[]
for x in r:
    a=(x.get('SNOW_ATTRIBUTES') or ',,').split(','); 
    if x.get('SNOW') in(None,''): continue
    o.append((by[x['STATION']],x['DATE'],0. if a[0]=='T' else float(x['SNOW']),a[1].strip() if len(a)>1 else '',float(x['PRCP']) if x.get('PRCP') not in(None,'') else None))
o=pd.DataFrame(o,columns=['station_id','date','snow','q','prcp']); o.to_csv('obs.csv',index=False); print(len(o),o.date.max(),o.groupby('date').size().tail(12).to_dict())
