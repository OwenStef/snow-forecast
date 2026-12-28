# which 24 hours of the hourly weather model best match each source's dated day
import json,numpy as np,sys
sys.path.insert(0,'py'); import ifs
P=[p for p in json.load(open('P.json')) if p['id'].split(':')[1] not in('AK','BC','AB','YK')]
def lagscan(items,nm):
    out={}
    for L in range(-48,49,6):
        c=[]
        for h,v in items:   # v[i] dated 2020-10-01+i ; window starts at local(-8) midnight of that date + L
            a=(np.arange(35,150)*24)+8+L; m=np.array([h[x:x+24].sum() for x in a]); y=v[35:150]; ok=~np.isnan(y)
            if ok.sum()>90 and np.nansum(y)>50: c.append(np.corrcoef(m[ok],y[ok])[0,1])
        out[L]=round(float(np.median(c)),2)
    print(nm,len(c),out)
pr=lambda p:np.nan_to_num(np.load(f"ifs/{ifs.idx(p['lat'],p['lon'])}.npz")['precipitation'])
I=[]
for p in P[::3]:
    q=json.load(open(f"prism/{p['id'].replace(':','_')}.json"))['data']; I.append((pr(p),np.array([x[1] if x[1] not in(None,-999) else np.nan for x in q],float)*25.4))
lagscan(I,'PRISM entry dated D')
raw={r['stationTriplet']:r for r in json.load(open('sntl.json'))}; days={}
import datetime as dt
D=[(dt.date(2020,10,1)+dt.timedelta(i)).isoformat() for i in range(200)]; J=[]
for n in json.load(open('N.json'))[::5]:
    d={v['date'][:10]:v['value'] for e in raw[n['id']]['data'] if e['stationElement']['elementCode']=='PREC' for v in e['values'] if v.get('value') is not None}
    F=np.array([d.get(x,np.nan) for x in D]); J.append((pr(n),np.concatenate([[np.nan],np.diff(F)])*25.4))
lagscan(J,'SNOTEL value(D)-value(D-1)')
