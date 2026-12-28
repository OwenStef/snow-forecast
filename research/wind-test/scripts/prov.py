import pandas as pd,json,urllib.request,concurrent.futures as cf,glob
c=pd.read_csv('cand.csv').set_index('id')
def pr(i):
    try: 
        q=urllib.request.Request('https://api.weather.gov/stations/'+i,headers={'User-Agent':'storm-sense/1.0'}); return i,json.load(urllib.request.urlopen(q,timeout=30))['properties'].get('provider')
    except Exception as e: return i,None
D=[x for f in glob.glob('obs/*DCP.csv') for x in pd.read_csv(f,usecols=['station']).station.unique()]
with cf.ThreadPoolExecutor(8) as e: P=dict(e.map(pr,sorted(set(D)&set(c.index))))
json.dump(P,open('prov.json','w'))
