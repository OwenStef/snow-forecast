import json,re,requests,pandas as pd,numpy as np,io,math
from concurrent.futures import ThreadPoolExecutor
s=requests.Session();U='https://www.data.jma.go.jp/stats/'
def pref(n):
    r=s.get(U+f'etrn/select/prefecture.php?prec_no={n}',timeout=40);r.encoding='utf-8'
    return [(n,)+tuple(x.strip("'") for x in m.split(',')) for m in re.findall(r"viewPoint\(([^)]*)\)",r.text)]
with ThreadPoolExecutor(3) as e:pp=sum(e.map(pref,[*range(11,25),*range(31,37),*range(40,58),*range(60,75)]),[])
pd.DataFrame(pp).drop_duplicates().to_pickle('jma_pts.pkl');print(len(pp),pp[:2])
def day(d):
    r=s.get(U+f'data/mdrr/snc_rct/alltable/smsnd_sm{d:%m%d}.csv',timeout=40)
    if r.status_code!=200:return None
    t=pd.read_csv(io.BytesIO(r.content),encoding='shift_jis',encoding_errors='replace',dtype=str);t.columns=range(t.shape[1]);return pd.DataFrame(dict(id=t[0],pref=t[1],name=t[2],date=t[4]+'-'+t[5]+'-'+t[6],cum=pd.to_numeric(t[9],errors='coerce'),q=t[10],since=t[11]+'-'+t[12]+'-'+t[13]))
with ThreadPoolExecutor(3) as e:d=[x for x in e.map(day,pd.date_range('2026-11-01','2026-12-26')) if x is not None]
d=pd.concat(d);d.to_pickle('jma_snow.pkl');print(len(d),d.date.min(),d.date.max(),d.since.value_counts().head(3).to_dict(),d.q.value_counts().to_dict())
g=json.load(open('/tmp/intl/geom'));st=[x for x in g['stations'] if x['is_active'] and x['valid_to'][:4]=='2100'];r=[]
B='https://dataset.api.hub.geosphere.at/v1/station/historical/klima-v2-1d'
for i in range(0,len(st),100):
    q=[('parameters','shneu_manu,sh,rr'),('start','2026-10-15'),('end','2026-12-26'),('station_ids',','.join(str(x['id']) for x in st[i:i+100])),('output_format','csv')];x=s.get(B,params=q,timeout=100)
    if x.status_code!=200:print(x.status_code,x.text[:300]);break
    r.append(pd.read_csv(io.StringIO(x.text)))
if r:r=pd.concat(r);r.to_pickle('geo.pkl');pd.DataFrame(st).to_pickle('geo_st.pkl');print(r.head(3),r.count())
