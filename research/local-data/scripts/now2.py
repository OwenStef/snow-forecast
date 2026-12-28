import json,sys,time,numpy as np,datetime as dt,urllib.request,urllib.parse
sys.path.insert(0,'py'); import ifs
from concurrent.futures import ThreadPoolExecutor
S={s['stationTriplet']:s for s in json.load(open('src/awdball.b'))}; A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'
j=json.load(open('now.json')); T=[r['stationTriplet'] for r in j['D']]
q=lambda c,el,dur,a,b,**k:json.load(urllib.request.urlopen(A+urllib.parse.urlencode(dict(stationTriplets=','.join(c),elements=el,duration=dur,beginDate=a,endDate=b,**k)),timeout=60))
C=[k for k,s in S.items() if s['networkCode']=='SNOW' and s['stateCode'] in('CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM')]
def pr(k): 
    s=S[k]
    for _ in range(3):
        try: return k,json.load(urllib.request.urlopen(f"https://data.rcc-acis.org/GridData?loc={s['longitude']},{s['latitude']}&grid=21&sdate=2021-10-02&edate=2021-12-26&elems=pcpn&meta=elev&output=json",timeout=30))
        except Exception as e: time.sleep(1)
    return k,None
a,b=ifs.ep('2026-10-01')+8,ifs.ep('2026-12-26')+8
def mod(k): return k,ifs.series('precipitation',ifs.idx(S[k]['latitude'],S[k]['longitude']),a,b)
with ThreadPoolExecutor(5) as p, ThreadPoolExecutor(40) as m:
    f1=p.map(lambda i:q(C[i:i+60],'WTEQ,SNWD','SEMIMONTHLY','2026-10-01','2027-01-01',periodRef='END'),range(0,len(C),60)); f3=p.map(lambda i:q(T[i:i+40],'PREC','DAILY','2021-10-01','2021-12-27'),range(0,len(T),40)); f2=p.map(pr,T); M=dict(m.map(mod,T)); H=sum(f1,[]); O=sum(f3,[]); P21=dict(f2)
n=[(r['stationTriplet'],v['collectionDate'][:10],v['value']) for r in H for e in r['data'] if e['stationElement']['elementCode']=='WTEQ' for v in e['values'] if v.get('value') is not None and (v.get('collectionDate')or'')>'2026-12-10']; print('December hand surveys filed so far:',len(n),n[:3])
def day(r,el): return {v['date'][:10]:v['value'] for e in r['data'] if e['stationElement']['elementCode']==el for v in e['values'] if v.get('value') is not None}
def cmp(rows,G,y,nm):
    e=[];cor=[];em=[];cm=[];out={}
    for r in rows:
        k=r['stationTriplet'];d=day(r,'PREC');g=G.get(k)
        if not g or f'{y}-10-01' not in d or f'{y}-12-25' not in d: continue
        E=S[k]['elevation']*.3048;c=g['meta']['elev']*.3048
        # map entries Oct 2 to Dec 26 hold local days Oct 1 to 25 Dec; the gauge's day D is value(D)-value(D-1)
        x=[(dt.date.fromisoformat(t)-dt.timedelta(1),v) for t,v in g['data'] if v is not None and v>=0]; x=[(t,v*np.exp(.04*(E-c)/100)) for t,v in x if f'{y}-10-02'<=t.isoformat()<=f'{y}-12-25']
        p=sum(v for _,v in x); o=d[f'{y}-12-25']-d[f'{y}-10-01']
        if o<4 or len(x)<83: continue
        e.append((p-o)/o); out[k]=(o,p,E)
        dd=[(v,d.get(t.isoformat(),np.nan)-d.get((t-dt.timedelta(1)).isoformat(),np.nan)) for t,v in x]; dd=np.array([z for z in dd if not np.isnan(z[1])]); cor.append(np.corrcoef(dd.T)[0,1])
        if y==2026: h=np.nan_to_num(M[k]); m=h[24:].sum()/25.4; em.append((m-o)/o)
    e=np.array(e); print(f'{nm}: {len(e)} SNOTEL, water since Oct 1: miss {100*np.median(abs(e)):.0f}%, within a third {100*np.mean(abs(e)<1/3):.0f}%, lean {100*np.median(e):+.0f}%, day by day r {np.median(cor):.2f}')
    if em: em=np.array(em); print(f'   weather model alone, same stations: miss {100*np.median(abs(em)):.0f}%, within a third {100*np.mean(abs(em)<1/3):.0f}%, lean {100*np.median(em):+.0f}%')
    return out
o=cmp(j['D'],j['G'],2026,'This winter, preliminary PRISM'); cmp(O,P21,2021,'Same stretch of 2021, finished PRISM')
k='637:ID:SNTL';r=[x for x in j['D'] if x['stationTriplet']==k][0]; print('Mores Creek SNOTEL',S[k]['elevation'],S[k]['latitude'],S[k]['longitude'],'gauge vs map in',o.get(k))
for el in('PREC','WTEQ','SNWD','TAVG'): d=day(r,el); print(el,[(t[5:],d[t]) for t in sorted(d) if t>='2026-12-14' or t in('2026-11-15','2026-12-01')])
