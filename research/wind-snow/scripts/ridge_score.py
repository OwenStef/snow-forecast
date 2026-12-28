import pandas as pd,numpy as np,json,os,sys
C=sys.argv[1];F='/mnt/project-files/';d=pd.read_csv(C+'/ridge-pits.csv',parse_dates=['date'])
S=pd.read_csv(F+'terrain-wind/wind-station-terrain.csv').iloc[:,:18].set_index('id');cache={}
def st(i,w):
    if (i,w) in cache:return cache[i,w]
    f=f'{C}/st/{i}_{w}.csv';o=None
    try:x=pd.read_csv(f,low_memory=False)
    except Exception:x=pd.DataFrame()
    if len(x):
        t=pd.to_datetime(x.iloc[:,1],errors='coerce');c=list(x.columns)
        if 'sknt' in c:v=pd.to_numeric(x.sknt,errors='coerce')*1.15078;a=pd.to_numeric(x.drct,errors='coerce')
        else:
            vs=[k for k in c if k[:5]=='USIRG'];as_=[k for k in c if k[:5]=='UDIRG'];v=x[vs].bfill(axis=1).iloc[:,0] if vs else pd.Series(np.nan,x.index);a=x[as_].bfill(axis=1).iloc[:,0] if as_ else v
        q=pd.DataFrame({'h':t.dt.floor('h'),'v':v,'sx':np.sin(np.radians(a)),'cx':np.cos(np.radians(a))}).dropna();q=q[(q.v>=0)&(q.v<=120)]
        q=q.groupby('h').mean()
        if len(q)>48:o=q
    cache[i,w]=o;return o
def feat(w,a,az):
    p=w**4;to=np.arctan2((p*np.sin(a)).sum(),(p*np.cos(a)).sum())+np.pi;t=np.radians(az);return np.cos(t-to),(p*np.clip(np.cos(t-a-np.pi),0,None)).mean()
R=[]
for p in d.itertuples():
    J=json.load(open(f'{C}/om2/{p.id}.json'));h=J['hourly'];off=pd.Timedelta(seconds=J['utc_offset_seconds']);end=p.date.normalize()+pd.Timedelta(hours=12)-off
    k=slice(12,84);mw=np.array(h['wind_speed_10m'][k],float);ma=np.radians(np.array(h['wind_direction_10m'][k],float))
    r=dict(id=p.id,mmax=mw.max(),new=np.nansum(np.array(h['snowfall'][k],float)),t=np.nanmean(np.array(h['temperature_2m'][k],float)));r['mlee'],r['mload']=feat(mw,ma,p.az)
    for q in p.near.split(';'):
        i,km=q.split(':');s=st(i,p.win)
        if s is None:continue
        s=s[(s.index>end-pd.Timedelta(hours=72))&(s.index<=end)]
        if len(s)<48 or (s.v==0).mean()>.5:continue
        r.update(st=i,km=float(km),dz=abs(S.elev_m[i]-p.elevation_m),smax=s.v.max(),n=len(s),hrs23=(s.v>=23).sum());r['slee'],r['sload']=feat(s.v.values,np.arctan2(s.sx,s.cx).values,p.az);break
    R.append(r)
d=d.merge(pd.DataFrame(R),on='id');print('pits near a ridge station',len(d),'with readings',d.st.notna().sum());d=d[d.st.notna()].sample(frac=1,random_state=7).groupby(['pl','win']).head(3).copy()
d['y']=d.wind_loading=='yes';print('scored',len(d),d.wind_loading.value_counts().to_dict(),'stations',d.st.nunique(),'places',d.pl.nunique());print('peak wind median: station',d.smax.median().round(1),'model',d.mmax.median().round(1))
rng=np.random.default_rng(3)
def auc(s,y):
    r=pd.Series(np.asarray(s)).rank().values;y=np.asarray(y);n=y.sum();m=len(y)-n;return np.nan if n*m==0 else (r[y].sum()-n*(n+1)/2)/(n*m)
def boot(f,x,n=300):
    G=[g for _,g in x.groupby('pl')];return np.nanpercentile([f(pd.concat([G[i] for i in rng.integers(0,len(G),len(G))])) for _ in range(n)],[2.5,97.5]).round(2)
def show(lab,z):
    print(lab,'n',len(z),'yes',z.y.sum(),'|',' '.join(f'{k} {auc(z[k],z.y):.2f}' for k in('sload','smax','slee','mload','mmax','mlee')))
z=d[d.wind_loading!='previous'];show('ALL',z)
for k in('sload','mload','smax'):print(' range',k,boot(lambda x:auc(x[k],x.y),z))
print(' station minus model load',round(auc(z.sload,z.y)-auc(z.mload,z.y),3),boot(lambda x:auc(x.sload,x.y)-auc(x.mload,x.y),z))
for l,q in(('within 8 km',z.km<=8),('within 16 km',z.km<=16),('height within 300 m',z.dz<=300),('16 km and 300 m',(z.km<=16)&(z.dz<=300))):show(l,z[q])
X=lambda q,s:np.c_[np.ones(len(q)),np.log(q[s+'load']+1)/5,q[s+'lee'],np.log1p(q.new)/2,q.t/10]
for s in'sm':
    tr,te=z[z.win<=2021],z[z.win>=2022];A=X(tr,s);y=tr.y.values.astype(float);b=np.zeros(5)
    for _ in range(50):
        p=1/(1+np.exp(-A@b));H=A.T@(A*(p*(1-p))[:,None])+np.diag([0,1,1,1,1.]);b+=np.linalg.solve(H,A.T@(y-p)-np.r_[0,b[1:]])
    te=te.assign(p=X(te,s)@b);print('mix',{'s':'station','m':'model'}[s],b.round(2),'fit',len(tr),'test',len(te),'yes',te.y.sum(),'score',round(auc(te.p,te.y),3),boot(lambda x:auc(x.p,x.y),te),'load alone there',round(auc(te[s+'load'],te.y),3))
nm=(d.hrs23>=1)&(d.slee>=.5);print('NOTE names',nm.sum(),'yes',round(d.y[nm].mean(),3),'yes or previous',round((d.wind_loading[nm]!='no').mean(),3),'| all others',(~nm).sum(),round(d.y[~nm].mean(),3),round((d.wind_loading[~nm]!='no').mean(),3));w=(d.hrs23>=1)&(d.slee<=-.5);print('windy but windward',w.sum(),round(d.y[w].mean(),3))
print('note right/false among yes v no: precision gap range',boot(lambda x:x.y[(x.hrs23>=1)&(x.slee>=.5)].mean()-x.y[~((x.hrs23>=1)&(x.slee>=.5))].mean(),d))
print(d.st.value_counts().head(8).to_dict())
