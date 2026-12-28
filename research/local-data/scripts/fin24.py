import json,numpy as np,datetime as dt,sys,os
sys.path.insert(0,'py'); import ifs
from crs2 import swe2,ND,frac
W={'CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM'}; g=lambda f:[p for p in json.load(open(f)) if p['id'].split(':')[1] in W]
S={s['stationTriplet']:s for s in json.load(open('src/awdball.b'))}; D0=dt.date(2023,10,1)
def load(p,ob):
    i=ifs.idx(p['lat'],p['lon']); z=np.load(f'f24/ifs/{i}.npz'); f=f"f24/pr/{p['id'].replace(':','_')}.json"
    if not os.path.exists(f): return None
    q=json.load(open(f)); E=q['meta']['elev']*.3048
    if E<-500: return None
    s=slice(8,ND*24+8); T=z['temperature_2m'][s].reshape(ND,24);R=np.nan_to_num(z['precipitation'][s]).reshape(ND,24);F=np.nan_to_num(z['snowfall_water_equivalent'][s]).reshape(ND,24)
    x=np.array([max(0,v[1]) if v[1] is not None else 0 for v in q['data'][:ND]],float)*25.4; w=(R+.002)/(R+.002).sum(1,keepdims=True); dz=(p['el']-float(z['elev']))/1000
    return dict(id=p['id'],y=2023,x=x,T=T.mean(1)-6.5*dz,Tw=(T*w).sum(1)-6.5*dz,sh=np.clip(F.sum(1)/np.maximum(R.sum(1),.05),0,1),dz=dz,h=(p['el']-E)/100,r=0,h4=0,W4=1,el=p['el'],ob=ob,raw=R.sum(1))
idx=lambda d:min(ND-1,(dt.date.fromisoformat(d)-D0).days-1)
C={}
for r in json.load(open('f24/courses.json')):
    for e in r['data']:
        if e['stationElement']['elementCode']=='WTEQ':
            for v in e['values']:
                d=(v.get('collectionDate') or '')[:10]
                if v.get('value') is not None and '2024-01-20'<=d<='2024-03-08' and v['value']*25.4>=100 and v.get('flag')!='E': C.setdefault(r['stationTriplet'],{})[d]=v['value']*25.4
P=g('P.json');N=g('N.json'); LL={p['id']:(p['lat'],p['lon'],p['el']) for p in P+N}
D=[x for p in P if p['id'] in C for x in [load(p,[(idx(d),v) for d,v in C[p['id']].items()])] if x]
w={}
for r in json.load(open('f24/sntl.json')):
    w[r['stationTriplet']]={v['date'][:10]:v['value'] for e in r['data'] if e['stationElement']['elementCode']=='WTEQ' for v in e['values'] if v.get('value') is not None}
B=[x for p in N for ob in [[(idx(d),w.get(p['id'],{})[d]*25.4) for d in('2024-02-01','2024-03-01') if w.get(p['id'],{}).get(d,0)*25.4>=50]] if ob for x in [load(p,ob)] if x]
print('courses',len(D),'surveys',sum(len(d['ob']) for d in D),'stations',len(B))
M0=('old',0,1,1,0);M1=('share',.2,2,.5,0); st={0:{},1:{}}
for d in B:
    s=swe2(d,*M1)
    for i,v in d['ob']: st[int(i>135)][d['id']]=np.log((v+20)/(s[i]+20))
rows=[]
for d in D:
    a,b,mix,bare=swe2(d,*M0),swe2(d,*M1),swe2(d,'share',.2,2,1,0),swe2(dict(d,x=d['raw'],h=0),*M0)
    for i,v in d['ob']:
        q=st[int(i>135)];ids=list(q);X=np.array([LL[j] for j in ids]);G=np.array([q[j] for j in ids]);la,lo,h=LL[d['id']];km=np.hypot((X[:,0]-la)*111.2,(X[:,1]-lo)*111.2*np.cos(np.radians(la)));o=np.argsort(km+abs(X[:,2]-h)/20)[:6];ww=np.exp(-km[o]/30-abs(X[o,2]-h)/600);f=np.clip(((ww*G[o]).sum()+np.log(1.09))/(ww.sum()+1),-.7,.7)
        rows.append((d['id'],v,bare[i],a[i],a[i]*1.09,mix[i]*1.09,b[i]*1.09,(b[i]+20)*np.exp(f)-20,d['T'][31:].mean()))
ids=np.array([r[0] for r in rows]);A=np.array([r[1:] for r in rows],float);v=A[:,0]; e=(A[:,1:7]-v[:,None])/v[:,None]; nm=['weather model alone','M0','M0 x1.09','M1 with melt 1','M1','M2']
f=lambda x:(100*np.median(abs(x)),100*np.mean(np.minimum(1,abs(x))))
for k,n in enumerate(nm): print(f'{n:22s} miss {f(e[:,k])[0]:.1f}%  capped mean {f(e[:,k])[1]:.1f}%  within a third {100*np.mean(abs(e[:,k])<1/3):.0f}%  lean {100*np.median(e[:,k]):+.0f}%')
gr=[np.where(ids==u)[0] for u in np.unique(ids)];rng=np.random.default_rng(0)
for a,b in((4,1),(5,4),(1,0)):
    z=np.array([np.subtract(f(e[j,a]),f(e[j,b])) for _ in range(1000) for j in [np.concatenate([gr[t] for t in rng.integers(0,len(gr),len(gr))])]]); print(nm[a],'minus',nm[b],'miss',np.percentile(z[:,0],[2.5,97.5]).round(1),'mean',np.percentile(z[:,1],[2.5,97.5]).round(1))
for lo,hi in((-30,-5),(-5,-2),(-2,20)):
    j=(A[:,7]>=lo)&(A[:,7]<hi); print(f'winter mean {lo} to {hi} C n{j.sum()}',[f'{n}: {f(e[j,k])[0]:.0f}/{f(e[j,k])[1]:.0f}' for k,n in enumerate(nm)])
