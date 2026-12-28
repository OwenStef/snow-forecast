import json,urllib.request,concurrent.futures as cf,pandas as pd,io
S=[]
for st in'CA NV UT CO WY MT ID OR WA NM AZ'.split():
    j=json.load(urllib.request.urlopen(f'https://mesonet.agron.iastate.edu/geojson/network/{st}_ASOS.geojson',timeout=60))
    for f in j['features']:
        p=f['properties'];e=p.get('elevation')
        if e and e>1500 and not p.get('archive_end'):S.append((p['sid'],f['geometry']['coordinates'][1],f['geometry']['coordinates'][0],e,st))
s=pd.DataFrame(S,columns=['id','lat','lon','elev','state']).sample(48,random_state=1).reset_index(drop=True)
def g(c):
    u='https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?data=tmpf&data=skyc1&data=skyc2&data=skyc3&year1=2026&month1=2&day1=15&year2=2026&month2=4&day2=30&tz=Etc/UTC&format=onlycomma&latlon=no&missing=M&trace=T&report_type=3&'+'&'.join('station='+x for x in c)
    return pd.read_csv(io.StringIO(urllib.request.urlopen(u,timeout=90).read().decode()))
c=[list(s.id[i:i+12]) for i in range(0,len(s),12)]
import time
o=[]
for x in c:
    o.append(g(x));time.sleep(6)
o=pd.concat(o)
o.to_parquet('night/obs.parquet');s=s[s.id.isin(o.station)];s.to_csv('night/points.csv',index=False);print(len(o),len(s))
