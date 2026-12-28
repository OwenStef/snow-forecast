# per lift-day: minutes seen in each status during 9:30-15:30 local, + sample counts
import json,glob,sys,collections,os,re
from concurrent.futures import ProcessPoolExecutor
import pandas as pd
def f(p):
    r=p.split('/')[1]; day=p.split('/')[-1][:10]; C=collections.defaultdict(collections.Counter); I={}
    for l in open(p,errors='replace'):
        try: x=json.loads(l)
        except Exception: continue
        lt=x.get('localTime') or ''; m=re.match(r'(?:\S+ )?(\d+):(\d\d)',lt)
        if not m: continue
        h=int(m[1])+int(m[2])/60; k=x.get('name'); I[k]=x.get('type')
        C[k][(int(h*2)/2,x.get('status'))]+=1
    return [(r,day,k,I[k],h,s,n) for k,c in C.items() for (h,s),n in c.items()]
if __name__=='__main__':
    F=sorted(glob.glob('data/*/lifts/2*.ndjson'))
    with ProcessPoolExecutor(4) as e: R=[y for z in e.map(f,F,chunksize=16) for y in z]
    d=pd.DataFrame(R,columns='resort day lift type hh status n'.split()); d.to_parquet('/tmp/w/lifts.parquet'); print(len(d)); t=d.groupby(['resort','status']).n.sum().unstack(fill_value=0); pd.set_option('display.width',300,'display.max_columns',50); print(t.T.to_string())
