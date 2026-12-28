import json,urllib.request,urllib.parse,time
from concurrent.futures import ThreadPoolExecutor
A='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/'
S=json.load(open('src/awdball.b'))
def g(a):
    c,el,dur=a; u=A+'data?'+urllib.parse.urlencode(dict(stationTriplets=','.join(c),elements=el,duration=dur,beginDate='2020-10-01',endDate='2022-04-05',**({'periodRef':'END'} if dur!='DAILY' else {})))
    for k in range(4):
        try: return json.load(urllib.request.urlopen(u,timeout=100))
        except Exception as e: err=e; time.sleep(2*k+1)
    print('fail',err,c[:1]); return []
def run(net,el,dur,n,out):
    ids=[s['stationTriplet'] for s in S if s['networkCode']==net]
    with ThreadPoolExecutor(6) as p: r=sum(p.map(g,[(ids[i:i+n],el,dur) for i in range(0,len(ids),n)]),[])
    json.dump(r,open(out,'w')); print(net,len(ids),len(r),r[0]['data'][0]['values'][:2] if r and r[0]['data'] else r[:1])
run('SNOW','WTEQ,SNWD','SEMIMONTHLY',60,'courses.json')
run('SNTL','PREC,WTEQ,TAVG','DAILY',12,'sntl.json')
