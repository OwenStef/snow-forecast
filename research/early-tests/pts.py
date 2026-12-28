import json,numpy as np,pandas as pd,io,requests
from omr import _s
d=pd.read_json('cand.json',dtype={'id':str})
R=json.load(open('regions.json')); A=[dict(r,region=g['id'],tz=g['tz']) for g in R for r in g['resorts']]
def mi(a,b,c,e): return np.hypot(a-c,(b-e)*np.cos(np.radians(a)))*69
g=d[(d.src=='ghcn')&(d.np>=65)].copy(); keep=set()
for a in A:
    x=g.copy(); x['dd']=mi(a['lat'],a['lon'],x.lat,x.lon); x=x[x.dd<=25]
    x['sc']=x.dd+abs(x.elev/.3048-a['mid'])/100+(x.nsnow<40)*10+(~x.id.str.startswith(('USC','US1')))*2
    keep|=set(x.sort_values('sc').id[:7])
p=pd.concat([d[d.src=='awdb'],g[g.id.isin(keep)]]).reset_index(drop=True); p['kind']='snow'
tz={r['id']:r['tz'] for r in R}
p['rtz']=p.region.map(tz)
# airports
l=pd.read_csv(io.StringIO(_s.get('https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/doc/ghcnh-station-list.csv').text),low_memory=False); l.columns=[c.strip().lower() for c in l.columns]
print(l.columns.tolist(),len(l)); print(l.iloc[0].to_dict())
l.to_pickle('hl.pkl'); p.to_pickle('pts_snow.pkl'); print(len(p),p.src.value_counts().to_dict(), p.groupby(['region','src']).size().unstack().fillna(0).astype(int).to_string())
