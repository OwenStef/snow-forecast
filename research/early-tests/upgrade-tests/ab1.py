import pandas as pd,numpy as np,subprocess,json,gzip
R=json.loads(subprocess.run(['node','-e',"import('/home/user/snow-forecast/places.mjs').then(m=>console.log(JSON.stringify(m.REGIONS.filter(g=>g.abroad))))"],capture_output=True,text=True).stdout)
A=pd.DataFrame([dict(a=r['name'],lat=r['lat'],lon=r['lon'],mid=r['mid']*.3048,region=g['id'],tz=g['tz']) for g in R for r in g['resorts']])
st=pd.read_fwf('/tmp/intl/st.txt',colspecs=[(0,11),(12,20),(21,30),(31,37),(41,71)],names='id lat lon elev name'.split());inv=pd.read_fwf('/tmp/intl/inv.txt',colspecs=[(0,11),(31,35),(36,40),(41,45)],names='id el a b'.split());inv=inv[(inv.b>=2026)&inv.el.isin(['SNOW','SNWD','PRCP'])]
st=st[st.id.isin(inv.id)];rows=[]
d=np.hypot((st.lat.values[:,None]-A.lat.values)*69,(st.lon.values[:,None]-A.lon.values)*69*np.cos(np.radians(A.lat.values)));i=d.argmin(1);st['dist']=d.min(1);st['region']=A.region.values[i];st['tz']=A.tz.values[i];st['area']=A.a.values[i];st=st[(st.dist<45)].reset_index(drop=True)
s=set(st.id);o=[]
with gzip.open('/tmp/intl/2026.gz','rt') as f:
    for l in f:
        if l[:11] in s:
            p=l.rstrip('\n').split(',')
            if p[1]>='20260925' and p[2] in('PRCP','SNOW','SNWD'):o.append(p)
o=pd.DataFrame(o,columns='id date el v m q s t'.split());o['v']=o.v.astype(float);o.to_pickle('ab_obs.pkl');st.to_pickle('ab_st.pkl')
g=o.groupby(['id','el']).agg(n=('v','size'),last=('date','max'),pos=('v',lambda v:(v>0).sum()),src=('s','first'),t=('t','first')).reset_index().merge(st,on='id');print(g.groupby(['region','el']).agg(st=('id','nunique'),n=('n','sum'),pos=('pos','sum'),last=('last','max'),elev=('elev','median'),emax=('elev','max')).to_string())
print(g[g.el!='PRCP'].drop(columns=['lat','lon','tz']).sort_values('elev').tail(25).to_string())
