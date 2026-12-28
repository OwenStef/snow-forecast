import json,urllib.request,concurrent.futures as cf,subprocess,math,pandas as pd
P=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as p from '/home/user/snow-forecast/places.mjs';const R=p.REGIONS??p.regions;console.log(JSON.stringify({k:Object.keys(p),R}))"]))
print(P['k']); R=P['R']; R=list(R.values()) if isinstance(R,dict) else R
W='tahoe california northwest idaho utah colorado rockies southwest'.split()
A=[dict(region=r['id'],**{k:x[k] for k in('id','name','lat','lon','base','summit','mid')}, tz=r['tz'] if 'tz' in r else r.get('timezone')) for r in R if r['id'] in W for x in r['resorts']]
json.dump(A,open('areas.json','w')); print(len(A),A[0])
nets=[f'{s}_{n}' for s in 'CA NV OR WA ID UT CO MT WY NM AZ'.split() for n in('DCP','RWIS','ASOS')]
def g(n):
    try: return n,json.load(urllib.request.urlopen(f'https://mesonet.agron.iastate.edu/geojson/network/{n}.geojson',timeout=60))['features']
    except Exception as e: return n,[]
def mi(a,b,c,d):
    p=math.pi/180; h=math.sin((c-a)*p/2)**2+math.cos(a*p)*math.cos(c*p)*math.sin((d-b)*p/2)**2; return 7917.5*math.asin(h**.5)
out=[]
with cf.ThreadPoolExecutor(6) as e:
    for n,F in e.map(g,nets):
        for f in F:
            x,y=f['geometry']['coordinates'][:2]; p=f['properties']; el=(p.get('elevation') or 0)*3.28084
            a=min(A,key=lambda a:mi(y,x,a['lat'],a['lon'])); d=mi(y,x,a['lat'],a['lon'])
            if d<=12 and el>=a['base']-300 and p.get('online'): out.append((n,f['id'],p['sname'],y,x,round(el),a['region'],a['name'],round(d,1),a['base'],a['summit'],a['tz']))
d=pd.DataFrame(out,columns='net id name lat lon elev region area mi base summit tz'.split()); d.to_csv('cand.csv',index=False); print(d.groupby(['net']).size().to_dict(),len(d))
