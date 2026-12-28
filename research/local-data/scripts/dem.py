import json,numpy as np,time,math,threading,collections as C,sys
sys.path.insert(0,'/tmp/w/py'); import ifs
from concurrent.futures import ThreadPoolExecutor
rd={};lk=C.defaultdict(threading.Lock)
def el(la,lo):
    k=math.floor(la)
    with lk[k]:
        if k not in rd:
            try: rd[k]=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,f'openmeteo/data/copernicus_dem90/static/lat_{k}.om')
            except Exception: rd[k]=None
    r=rd[k]
    if r is None: return None
    n,m=r.shape; i=min(n-1,int((la-k)*n)); j=min(m-1,int((lo+180)/360*m)); return float(r[(slice(i,i+1),slice(j,j+1))].ravel()[0])
if __name__=='__main__':
    P=json.load(open('/tmp/w/else.json')); t=time.time()
    with ThreadPoolExecutor(32) as ex: E=list(ex.map(lambda p:el(p['lat'],p['lon']),P))
    json.dump({p['id']:e for p,e in zip(P,E)},open('/tmp/w/dem.json','w')); print(time.time()-t)
    d=np.array([(p['el']-e) if e is not None else np.nan for p,e in zip(P,E)]); a=abs(d); print('missing',np.isnan(d).sum(),'quantiles',np.nanpercentile(a,[25,50,75,90,95]),'within 200',np.nanmean(a<=200)); 
    for g in C.Counter(p['reg'] for p in P): m=np.array([p['reg']==g for p in P]); print(g,m.sum(),'median gap %.0f'%np.nanmedian(d[m]),'within 200: %.2f'%np.nanmean(a[m]<=200))
