import io,contextlib,sys; sys.argv=['x','2023,2024,2025']
with contextlib.redirect_stdout(io.StringIO()): exec(open('stev.py').read().split("three=['ifs'")[0])
R=[]
for p,d,o,y in D:
    if p['id'][:2]!='AK': continue
    for t,v in o: k=(dt.date.fromisoformat(t)-dt.date(y,10,1)).days-1; R.append((p['id'],t,v,pr(p,d,['ifs'],k),p['lat'],p['lon'],p['el']))
f=lambda s,v:'miss %.0f mean %.0f lean %+.0f'%(100*np.median(abs(s-v)/v),100*np.mean(np.minimum(1,abs(s-v)/v)),100*np.median((s-v)/v))
import collections as C; by=C.defaultdict(list); [by[r[1]].append(r) for r in R]; v=np.array([r[2] for r in R]); s=np.array([r[3] for r in R]); print(len(R),'ECMWF alone',f(s,v)); y=np.array([int(r[1][:4]) for r in R])
for L in(20,40,80):
    for T in(30,80,200):
        o=[];nk=[]
        for r in R:
            q=[x for x in by[r[1]] if x[0]!=r[0]]; km=np.array([np.hypot((x[4]-r[4])*111.2,(x[5]-r[5])*111.2*np.cos(np.radians(r[4]))) for x in q]); w=np.exp(-km/L-abs(np.array([x[6]-r[6] for x in q]))/600); l=np.array([np.log((x[2]+20)/(x[3]+20)) for x in q]); i=np.argsort(-w)[:5]; nk.append(km.min()); a=np.exp(-km.min()/T); g=(w[i]*l[i]).sum()/(w[i].sum()+1e-9)*a; o.append((r[3]+20)*np.exp(g)-20)
        o=np.array(o); nk=np.array(nk); print(L,T,f(o,v),'|',*[f'{Y}: {f(o[y==Y],v[y==Y])} (alone {f(s[y==Y],v[y==Y])})' for Y in(2024,2025,2026)] if L==40 else '')
for a,b in((0,15),(15,30),(30,60),(60,500)): m=(nk>=a)&(nk<b); print('nearest station',a,b,'km n',m.sum(),'alone',f(s[m],v[m]),'corrected',f(o[m],v[m]))
