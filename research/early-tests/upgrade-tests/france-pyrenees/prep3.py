import pandas as pd,json,numpy as np
n=pd.read_csv('dl/nivo.csv.gz',sep=';');n=n[n.validity_time>='2026-11-01'].copy();n['t']=pd.to_datetime(n.validity_time).dt.tz_localize(None);n['d']=n.t.dt.normalize()
print(n[n.ssfrai.notna()].groupby('perssfrai').agg(k=('ssfrai','size'),m=('ssfrai','mean'),st=('name','nunique'),h=('t',lambda x:x.dt.hour.median()),ex=('name',lambda x:list(x.unique()[:6]))).to_string())
f=n[n.ssfrai.notna()&(n.Altitude>=1000)&(n.t.dt.hour<=10)].sort_values('t').drop_duplicates(['geo_id_wigos','d']);f['dh']=f.ht_neige-f.groupby('geo_id_wigos').ht_neige.shift();f['gap']=f.groupby('geo_id_wigos').d.diff().dt.days
print('rows',len(f),f.geo_id_wigos.nunique(),'per station',f.groupby('geo_id_wigos').size().describe().to_dict());print('gap',f.gap.value_counts().head(8).to_dict())
s=f[f.ssfrai>=.03]
for g in(1,2,3,5):
    q=s[s.gap==g];print(g,len(q),'new',q.ssfrai.mean().round(3),'depth change',q.dh.mean().round(3))
print('by date',f.groupby('d').agg(k=('ssfrai','size'),m=('ssfrai','mean')).T.round(2).to_string())
print('wmo vs wigos',f.geo_id_wmo.nunique(),f.name.nunique(),'coord changes',f.groupby('geo_id_wigos').lat.nunique().max())
f.to_pickle('fr.pkl')
c=pd.DataFrame(json.load(open('dl/cat.json')));c['v']=c.valor.astype(float);c['d']=pd.to_datetime(c.data_lectura);S=pd.DataFrame(json.load(open('dl/catst.json'))).drop_duplicates('codi_estacio').set_index('codi_estacio')
c['alt']=c.codi_estacio.map(S.altitud.astype(float));c['lat']=c.codi_estacio.map(S.latitud.astype(float));c['lon']=c.codi_estacio.map(S.longitud.astype(float));print(c.groupby('nom_estacio').agg(alt=('alt','first'),k=('v','size'),sum=('v','sum'),mx=('v','max')).to_string())
h=pd.DataFrame(json.load(open('dl/cat30.json')));h['t']=pd.to_datetime(h.data_lectura);h['v']=h.valor_lectura.astype(float);print('30m range',h.t.min(),h.t.max(),h.codi_estat.value_counts(dropna=False).to_dict());w=h.pivot_table(index='t',columns='codi_estacio',values='v')
r={}
hi=c[c.alt>=1000]
for sh in range(-12,31,3):
    a=[]
    for e,d,v in zip(hi.codi_estacio,hi.d,hi.v):
        if e not in w:continue
        x=w[e].reindex(pd.date_range(d+pd.Timedelta(hours=sh-24),d+pd.Timedelta(hours=sh),freq='30min')).dropna()
        if len(x)>40:a.append((v,max(x.iloc[-1]-x.iloc[0],0),np.clip(x.diff(),0,None).sum()))
    a=np.array(a);r[sh]=(len(a),*(round(np.corrcoef(a[:,0],a[:,i])[0,1],3) for i in(1,2)),round(abs(a[:,0]-a[:,1]).mean(),2),round(abs(a[:,0]-a[:,2]).mean(),2))
print('window END hour after date 00 UTC: n, r net, r sum of rises, mae net, mae rises');[print(k,v) for k,v in r.items()]
b=hi.sort_values('v').tail(4);[print(e,d,v,w[e].reindex(pd.date_range(d-pd.Timedelta(hours=24),d+pd.Timedelta(hours=33),freq='3h')).tolist()) for e,d,v in zip(b.codi_estacio,b.d,b.v)]
hi.to_pickle('cat.pkl')
