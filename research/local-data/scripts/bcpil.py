# BC: does the nearest automatic snow pillow's own reading improve the four-model snow at hand surveys?
import json,sys,numpy as np,datetime as dt,sh2; from sh2 import day,pred,P as HP
A=['ifs','cmc_gem_hrdps','ncep_gfs013','dwd_icon']; Q={p['id']:p for p in json.load(open('bc/PIL.json'))}
km=lambda a,b:np.hypot((a['lat']-b['lat'])*111.2,(a['lon']-b['lon'])*111.2*np.cos(np.radians(a['lat'])))
def day2(m,i,y): # the same reader on the pillow's files
    o=sh2.P; sh2.P=Q; 
    try: return eval("f(m,i,y)",dict(f=DP,m=m,i=i,y=y))
    finally: sh2.P=o
src=open('sh2.py').read(); ns={}; exec(src[:src.index("def share")].replace("f'sh/{m}","f'shp/{m}"),ns); ns['P'].clear(); ns['P'].update(Q); DP=ns['day']
cache={}
def pil(i,y):
    if (i,y) not in cache:
        X={m:DP(m,i,y) for m in A}; X={m:x for m,x in X.items() if x}; cache[i,y]=pred(X,list(X),'ifs') if 'ifs' in X and len(X)>=3 else None
    return cache[i,y]
R=[]
for i,p in HP.items():
    near=sorted([(km(p,q),q) for q in Q.values()],key=lambda z:z[0]); near=[z for z in near if 2<z[0]<80]
    for y in(2023,2024,2025):
        ob=[(d,v) for d,v in p['obs'].items() if d[:4]==str(y+1) and v>=100]
        if not ob: continue
        X={m:day(m,i,y) for m in A}
        if not all(X.values()): continue
        s=pred(X,A,'ifs')
        for d,v in ob:
            j=(dt.date.fromisoformat(d)-dt.date(y,10,1)).days-1; q=[]
            for k,x in near[:12]:
                o=x['obs'].get(d); m=pil(x['id'],y)
                if o is not None and m is not None: q.append((k,x['el']-p['el'],np.log((o+20)/(m[min(j,len(m)-1)]+20))))
            R.append(dict(id=i,y=y,v=v,s=s[min(j,len(s)-1)],q=q,lon=p['lon'],X=X,j=j,el=p['el']))
v=np.array([r['v'] for r in R]); s=np.array([r['s'] for r in R]); Y=np.array([r['y'] for r in R]); co=np.array([r['lon']<-121 for r in R]); print(len(R),'surveys',len({r['id'] for r in R}),'courses; nearest km',np.percentile([r['q'][0][0] if r['q'] else 99 for r in R],[25,50,75]))
f=lambda e:'%4.1f/%4.1f/%+3.0f'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e))
def corr(r,R0,n,L,dz,sh):
    q=[(k,z,a) for k,z,a in r['q'] if k<R0][:n]
    if not q: return 0.
    w=np.array([np.exp(-k/L-abs(z)/dz) for k,z,a in q]); a=np.array([z[2] for z in q]); return float((w@a)/(w.sum()+sh))
def ev(n,c):
    e=((s+20)*np.exp(np.clip(c,-1.2,1.2))-20-v)/v; tr=Y<2025; print(n.ljust(40),'choose:',f(e[tr]),'coast',f(e[tr&co]),'inland',f(e[tr&~co]),'| 2025-26:',f(e[~tr]),'coast',f(e[~tr&co]),'inland',f(e[~tr&~co])); return e
if __name__=='__main__':
    ev('four models',np.zeros(len(R)))
    for a in((25,1,1e9,1e9,0),(50,1,1e9,1e9,0),(80,1,1e9,1e9,0),(80,3,30,1e9,0),(80,5,30,600,0),(80,5,30,600,.2),(80,8,30,600,.2),(80,8,50,1000,.2),(80,8,30,600,.5),(80,12,50,600,.5)): ev('pillow km %g n %g L %g dz %g shrink %g'%a,np.array([corr(r,*a) for r in R]))
