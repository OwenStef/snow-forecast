import json,os,numpy as np
P={p['id']:p for p in json.load(open('n3.json')) if p['reg']=='Tatras'}; r1=json.load(open('n1.json')); xs=np.array([r['H'] for r in r1]); by=np.array([r['by'] for r in r1]); o=np.argsort(xs); st=lambda H:H*np.interp(H,xs[o],by[o])
Q=[]
for i,p in P.items():
    f=[f'eo/{d}/{i}.json' for d in('n3','t3a')]
    if all(map(os.path.exists,f)):
        a,b=[json.load(open(x))['H'] for x in f]
        if a>5 and b>5: Q.append((p['hs'],st(a),st(b),p['y'],p['m'],p['el'],p['cell']))
h,a,b,y,m,el=[np.array([q[k] for q in Q],float) for k in range(6)]; cell=[q[6] for q in Q]; print(len(Q))
s=lambda x,n:print(n.ljust(8),'miss %.0f lean %+.0f within30 %.0f'%(100*np.median(abs(x/h-1)),100*np.median(x/h-1),100*(abs(x/h-1)<.3).mean()))
g=np.log(b/a)/np.log(1.45); print('power',np.median(g))
for w in(1,1.2,1.3,1.45,1.6,1.8): s(a*w**g,str(w))
s(np.full(len(h),np.median(h)),'always'); print('corr',np.corrcoef(np.log(a),np.log(h))[0,1])
for w in(1.45,): 
    for k,lab in((m,'month'),(y,'winter'),(el//400*400,'height')): print(lab,[(int(v),int((k==v).sum()),round(100*np.median(b[k==v]/h[k==v]-1))) for v in sorted(set(k)) if (k==v).sum()>5])
import collections as C; print([(c,n,round(100*np.median([q[2]/q[0]-1 for q in Q if q[6]==c]))) for c,n in C.Counter(cell).most_common(8)])
