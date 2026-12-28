import sys
from tune import *
nx={r['stationTriplet']:r for r in raw.values()}; out=[]
S_=[(s['id'],s['lat'],s['lon'],s['el']) for s in N]; keep=set()
for p in P:
    i=ifs.idx(p['lat'],p['lon']); z=np.load(f'ifs/{i}.npz'); td=np.load(f'td/{i}.npy'); a=off*24
    n=ND*24; km=[(float(np.hypot((s[1]-p['lat'])*111.2,(s[2]-p['lon'])*111.2*np.cos(np.radians(p['lat'])))),s) for s in S_]; km=sorted(km)[:4]; near=[(k,s) for k,s in km if k<25]; keep|={s[0] for _,s in near}
    out.append(dict(id=p['id'],el=p['el'],lon=p['lon'],obs={d:v for d,v in p['obs'].items() if d in di and v>=100},elev=float(z['elev']),ta=[round(float(x),1) for x in z['temperature_2m'][a:a+n]],td=[round(float(x),1) for x in td[a:a+n]],p=[round(float(x),2) for x in np.nan_to_num(z['precipitation'][a:a+n])],near=[[k,s[0],s[3]] for k,s in near],us='prism' in p))
sd={}
for k in keep:
    d={}
    for e in raw[k]['data']:
        c={'PREC':'fall','WTEQ':'water','TAVG':'avg'}.get(e['stationElement']['elementCode'])
        if c:
            for v in e['values']:
                if v['date'][:10] in di and v.get('value') is not None: d.setdefault(v['date'][:10],{})[c]=v['value']
    sd[k]=d
json.dump(dict(t0=D0.isoformat(),P=out,S=sd),open(f'dump{sys.argv[1]}.json','w'))
