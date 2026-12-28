# joins pits, weather and stations into one JSON file per pit for the JS runner
import json,sys,os,numpy as np,calendar; sys.path.insert(0,'/tmp/w/py'); from ifs import idx
S={s['stationTriplet']:s for s in json.load(open('/tmp/w/stn.json'))}; C={'PREC':'fall','WTEQ':'water','TAVG':'avg','SNWD':'depth'}; cache={}
def st(k,y):
    if k not in cache: cache[k]=json.load(open('/tmp/w/sno/'+k.replace(':','_')+'.json'))
    d={}
    for e in (cache[k][0]['data'] if cache[k] else []):
        c=C.get(e['stationElement']['elementCode'])
        if c:
            for v in e['values']:
                if v.get('value') is not None and f'{y}-10-01'<=v['date']<=f'{y+1}-05-02': d.setdefault(v['date'],{})[c]=v['value']
    return d
for f in('train2','fresh'):
    os.makedirs(f'/tmp/w/in/{f}',exist_ok=True)
    for p in json.load(open(f'/tmp/w/{f}.json')):
        z=np.load(f"/tmp/w/ifs/{idx(p['lat'],p['lon'])}_{p['y']}.npz"); u,v=z['wind_u_component_10m'],z['wind_v_component_10m']; n=len(u)
        r=lambda a,k:[round(float(x),k) for x in a]
        raw=dict(t0=int(z['t0'])*3600000,n=n,ta=r(z['temperature_2m'],1),td=r(z['dew_point_2m'],1),p=r(z['precipitation'],1),sw=r(z['shortwave_radiation'],0),cc=r(z['cloud_cover'],0),vw=r(np.hypot(u,v),1),dw=r((np.degrees(np.arctan2(-u,-v))+360)%360,0),elev=float(z['elev']))
        json.dump(dict(pit=p,raw=raw,stations=[dict(id=k,km=d,elev=S[k]['elevation']*.3048,days=st(k,p['y'])) for d,k in p['st']]),open(f"/tmp/w/in/{f}/{p['id']}.json",'w'))
