import json,urllib.request,concurrent.futures as cf,pandas as pd,time,numpy as np
c=pd.read_csv('cand2.csv')
def f(n):
    for k in range(4):
        try: return n,json.load(urllib.request.urlopen(f'https://mesonet.agron.iastate.edu/api/1/currents.json?network={n}&minutes=1440',timeout=90))['data']
        except Exception as e: err=e; time.sleep(4)
    print(n,err); return n,[]
R=[]
with cf.ThreadPoolExecutor(3) as e:
    for n,d in e.map(f,c.net.unique()):
        for x in d: R.append((n,x['station'],x.get('gust'),x.get('sknt'),x.get('max_gust')))
r=pd.DataFrame(R,columns='net id gust sknt mg'.split()); k=r[(r.gust.notna())|((~r.net.str.endswith('DCP'))&r.sknt.notna())|(r.mg.notna())]
c=c[c.id.isin(k.id)]; c.to_csv('cand3.csv',index=False); print(len(r),len(c),c.groupby(c.net.str.split('_').str[1]).size().to_dict(),'>1067',(c.elev_m>1067).sum(),c[c.elev_m>1067].groupby(c.net.str.split('_').str[1]).size().to_dict())
