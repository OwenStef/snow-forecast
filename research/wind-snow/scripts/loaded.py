import pandas as pd,numpy as np,json,urllib.request,time,os,sys
from concurrent.futures import ThreadPoolExecutor
F='/mnt/project-files/';C=sys.argv[1]
d=pd.read_csv(F+'wind-snow/pits-wind-loading.csv');lk=json.load(open(F+'pit-model/locked.json'))['pits']
ids={str(x.get('id') if isinstance(x,dict) else x) for x in lk};print('locked pits in file',d.id.astype(str).isin(ids).sum())
d.date=pd.to_datetime(d.date);d['win']=d.date.dt.year+(d.date.dt.month>6)
az=dict(zip('N NE E SE S SW W NW'.split(),range(0,360,45)));d['az']=d.aspect.map(az)
d=d[d.az.notna()&(d.slope>=20)&d.date.dt.month.isin([12,1,2,3,4])&(d.win>=2018)&d.lat.between(31,70)&d.lon.between(-168,-60)]
d['pl']=d.lat.round(1).astype(str)+','+d.lon.round(1).astype(str);d=d.sample(frac=1,random_state=7).groupby(['pl','win']).head(3).head(1500);print('pits',len(d),d.wind_loading.value_counts().to_dict(),'places',d.pl.nunique())
def get(r):
    f=f'{C}/{r.id}.json'
    if os.path.exists(f):return json.load(open(f))
    u=f'https://archive-api.open-meteo.com/v1/archive?latitude={r.lat}&longitude={r.lon}&start_date={(r.date-pd.Timedelta(days=3)).date()}&end_date={r.date.date()}&hourly=wind_speed_10m,wind_direction_10m,wind_gusts_10m&timezone=auto&wind_speed_unit=mph'
    for k in range(4):
        try:
            j=json.load(urllib.request.urlopen(u,timeout=40))['hourly'];json.dump(j,open(f,'w'));return j
        except Exception as e:
            err=e;time.sleep(20 if '429' in str(e) else 3)
    print('failed',r.id,err);return None
os.makedirs(C,exist_ok=True)
with ThreadPoolExecutor(6) as p:J=list(p.map(get,d.itertuples()))
R=[]
for r,j in zip(d.itertuples(),J):
    if not j:R.append((np.nan,)*5);continue
    w=np.array(j['wind_speed_10m'][12:84],float);a=np.radians(np.array(j['wind_direction_10m'][12:84],float));g=np.array(j['wind_gusts_10m'][12:84],float)
    if np.isnan(w).any() or len(w)<70:R.append((np.nan,)*5);continue
    p=w**4;ux,uy=(p*np.sin(a)).sum(),(p*np.cos(a)).sum();to=np.arctan2(ux,uy)+np.pi;t=np.radians(r.az)
    R.append((w.max(),np.nanmax(g),np.cos(t-to),(p*np.clip(np.cos(t-a-np.pi),0,None)).sum(),w.mean()))
d[['wmax','gmax','lee','load','wmean']]=R;d=d.dropna(subset=['wmax','lee']);print('with wind',len(d))
d['side']=np.where(d.lee>=.5,'lee',np.where(d.lee<=-.5,'windward','side'));d['y']=d.wind_loading=='yes'
rng=np.random.default_rng(3)
def boot(f,x,n=400):
    G=[g for _,g in x.groupby('pl')];v=[f(pd.concat([G[i] for i in rng.integers(0,len(G),len(G))])) for _ in range(n)];return np.nanpercentile(v,[2.5,97.5]).round(3)
def auc(s,y):
    r=pd.Series(s.values).rank().values;y=y.values;n=y.sum();m=len(y)-n;return (r[y].sum()-n*(n+1)/2)/(n*m)
print(d.groupby('side').y.agg(['mean','size']).round(3));print(pd.crosstab(d.side,d.wind_loading,normalize='index').round(2))
gap=lambda x:x[x.side=='lee'].y.mean()-x[x.side=='windward'].y.mean();print('Q1 gap',round(gap(d),3),boot(gap,d))
b=pd.cut(d.wmax,[0,10,15,20,25,100]);print(d.groupby([b,'side'],observed=True).y.agg(['mean','size']).round(2).unstack().to_string())
for lo,hi in((0,15),(15,100)):
    x=d[(d.wmax>=lo)&(d.wmax<hi)];print('gap at peak wind',lo,hi,len(x),round(gap(x),3),boot(gap,x))
z=d[d.wind_loading!='previous']
for k in('wmax','gmax','lee','load'):print('Q2 AUC yes v no',k,round(auc(z[k],z.y),3),boot(lambda x:auc(x[k],x.y),z))
print('AUC by winter, load',z.groupby('win').apply(lambda x:round(auc(x.load,x.y),2)).to_dict())
print('aspect alone: yes share',d.groupby('aspect').y.mean().round(2).to_dict())
d.drop(columns=['lat','lon']).round(3).to_csv(C+'/../loaded.csv',index=False)
