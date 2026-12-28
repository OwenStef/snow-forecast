import json,subprocess,numpy as np,pandas as pd
f=pd.read_pickle('fr.pkl');c=pd.read_pickle('cat.pkl')
a=f.groupby('geo_id_wigos').agg(lat=('lat','first'),lon=('lon','first'),elev=('Altitude','first'),name=('name','first')).reset_index().rename(columns={'geo_id_wigos':'id'});a['id']='F'+a.id;a['net']='france'
b=c.groupby('codi_estacio').agg(lat=('lat','first'),lon=('lon','first'),elev=('alt','first'),name=('nom_estacio','first')).reset_index().rename(columns={'codi_estacio':'id'});b['id']='C'+b.id;b['net']='catalonia'
P=pd.concat([a,b],ignore_index=True);P['elev']=P.elev.astype(float)
R=json.loads(subprocess.run(['node','-e',"import('/home/user/snow-forecast/places.mjs').then(m=>console.log(JSON.stringify(m.REGIONS.filter(g=>g.abroad))))"],capture_output=True,text=True).stdout)
A=pd.DataFrame([dict(a=r['name'],lat=r['lat'],lon=r['lon'],mid=r['mid']*.3048,region=g['id']) for g in R for r in g['resorts']])
d=np.hypot((P.lat.values[:,None]-A.lat.values)*69,(P.lon.values[:,None]-A.lon.values)*69*np.cos(np.radians(P.lat.values[:,None])));i=d.argmin(1);P['dist']=d.min(1);P['area']=A.a.values[i];P['region']=A.region.values[i];P['mid']=A.mid.values[i]
P['part']=np.where(P.net=='catalonia','cat',np.where((P.lat<43.6)&(P.lon<3.2),'pyr',np.where(P.lat<43,'corsica','alps')))
print(P.groupby(['net','part']).agg(n=('id','size'),lo=('elev','min'),med=('elev','median'),hi=('elev','max'),near=('dist','median'),far=('dist','max'),mid=('mid','median')).to_string());P=P[P.dist<40].reset_index(drop=True);P['kind']='snow';P.to_pickle('Pin.pkl');print(len(P),P.part.value_counts().to_dict())
