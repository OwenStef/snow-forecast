import json,os,sys,numpy as np,datetime as dt
V=json.load(open('/tmp/w/crsswe.json'));P=json.load(open('/tmp/w/crs.json'))
def get(d):
    o={}
    for p in P:
        f=f"/tmp/w/{d}/{p['id']}.json"
        if not os.path.exists(f):continue
        x=json.load(open(f));q=x['prof']['0'];t=p['id'][1:].replace('_',':');D=dt.date.fromisoformat(p['t'][:10]);k=[(abs((dt.date.fromisoformat(a)-D).days),b) for a,b in V.get(t,{}).items() if a and b]
        if x['stopped'] or len(q['h'])<3 or not k or min(k)[0]>1:continue
        h=np.array(q['h']);w=(np.diff(np.r_[0,h])*np.array(q['rho'][:len(h)])).sum()/1000;real=min(k)[1]*2.54
        o[p['id']]=(h[-1]/p['hs'],w/real,(w/h[-1])/(real/p['hs']),p['m'])
    return o
B={d:get(d) for d in sys.argv[1:]};I=set.intersection(*[set(b) for b in B.values()])
for d,b in B.items():
    a=np.array([b[i] for i in I]);l=np.log(a[:,2]);e=np.log(a[:,0]);m=a[:,3]
    print(f'{d:12s} n{len(I)} depth bias {np.median(e):+.2f} miss {np.median(abs(e)):.3f} centred {np.median(abs(e-np.median(e))):.3f} | water {np.median(np.log(a[:,1])):+.2f} | density bias {np.median(l):+.3f} spread {np.median(abs(l-np.median(l))):.3f} by month',' '.join(f'{k}:{np.median(l[m==k]):+.2f}' for k in(12,1,2,3,4)))
