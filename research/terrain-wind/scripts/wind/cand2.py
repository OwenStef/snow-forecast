import json,urllib.request,concurrent.futures as cf,math,pandas as pd,numpy as np
nets=[f'{s}_{n}' for s in 'CA NV OR WA ID UT CO MT WY NM AZ'.split() for n in('DCP','RWIS','ASOS')]
def g(n):
    for k in range(3):
        try: return n,json.load(urllib.request.urlopen(f'https://mesonet.agron.iastate.edu/geojson/network/{n}.geojson',timeout=60))['features']
        except Exception as e: err=e
    print(n,err); return n,[]
o=[]
with cf.ThreadPoolExecutor(4) as e:
    for n,F in e.map(g,nets):
        for f in F:
            x,y=f['geometry']['coordinates'][:2]; p=f['properties']; el=(p.get('elevation') or 0)
            if p.get('online') and y<49.01: o.append((n,f['id'],p['sname'],y,x,el))
d=pd.DataFrame(o,columns='net id name lat lon elev_m'.split()).drop_duplicates('id'); d.to_csv('cand2.csv',index=False); print(len(d),d.groupby(d.net.str.split('_').str[1]).size().to_dict(),'>1067m',(d.elev_m>1067).sum(), d[(d.elev_m>1067)].groupby(d.net.str.split('_').str[1]).size().to_dict())
