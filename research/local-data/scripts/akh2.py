import json,os,urllib.request,urllib.parse,numpy as np,datetime as dt,collections as C
from sh2 import share,melt
A=[p for p in json.load(open('N.json')) if ':AK:' in p['id']]; f='aksn.json'
if not os.path.exists(f):
    u='https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?'+urllib.parse.urlencode(dict(stationTriplets=','.join(p['id'] for p in A),elements='WTEQ,PREC,TAVG',duration='DAILY',beginDate='2023-10-01',endDate='2026-04-02')); open(f,'wb').write(urllib.request.urlopen(u,timeout=110).read())
S={r['stationTriplet']:{e['stationElement']['elementCode']:{v['date'][:10]:v['value'] for v in e['values'] if v.get('value') is not None} for e in r['data']} for r in json.load(open(f))}
km=lambda a,b:np.hypot((a['lat']-b['lat'])*111.2,(a['lon']-b['lon'])*111.2*np.cos(np.radians(a['lat'])))
def fall(i,D): # daily water like forcing.mjs: gauge, or the pillow's gain when larger and below 1 C
    s=S[i]; o=np.full(len(D),np.nan)
    for k,d in enumerate(D):
        b=str(dt.date.fromisoformat(d)-dt.timedelta(1)); P,W,T=[s.get(x,{}) for x in('PREC','WTEQ','TAVG')]
        if d in P and b in P:
            t=T.get(d); g=W[d]-W[b] if d in W and b in W else 0; x=max(0,P[d]-P[b],g if t is None or t<33.8 else 0); o[k]=x*25.4 if x<8 else np.nan
    return o
R=[]
for p in A:
    q=[(km(p,x),x) for x in A if x is not p]; q=sorted([z for z in q if z[0]<25],key=lambda z:z[0])[:4]
    if not q or p['id'] not in S: continue
    for y in(2023,2024,2025):
        fn=f"st/ifs/AK_{p['id'].replace(':','_')}_{y}.npz"
        if not os.path.exists(fn): continue
        z=np.load(fn); T,P,F=[z[k] for k in('temperature_2m','precipitation','snowfall_water_equivalent')]; n=len(T)//24-1; T,P,F=[np.nan_to_num(x[8:8+24*n]).reshape(n,24) for x in(T,P,F)]; dz=(p['el']-float(z['elev']))/1000; D=[str(dt.date(y,10,1)+dt.timedelta(i)) for i in range(n)]
        w=(P+.002)/(P+.002).sum(1,keepdims=True); d=dict(Tw=(T*w).sum(1)-5*dz,Tm=T.mean(1)-5*dz,s=np.clip(F.sum(1)/np.maximum(P.sum(1),.05),0,1),dz=dz); fr=share(d); ec=P.sum(1)
        N={0:[],.02:[],.04:[]}; wt=[]; tf=[]
        for k,x in q:
            if x['id'] not in S: continue
            a=fall(x['id'],D)
            if np.isnan(a).mean()>.2: continue
            c=1/((k+1)*(1+abs(x['el']-p['el'])/300)); wt.append(c); [N[g].append(a*np.exp(g*(p['el']-x['el'])/100)) for g in N]; ta=np.array([S[x['id']].get('TAVG',{}).get(e,np.nan) for e in D],float); tf.append((ta-32)/1.8-5*(p['el']-x['el'])/1000-d['Tm'])
        if not wt: continue
        wt=np.array(wt)[:,None]; mix=lambda L:(lambda a:np.where(np.isnan(a),ec,a))(np.nansum(np.array(L)*wt,0)/np.maximum(((~np.isnan(np.array(L)))*wt).sum(0),1e-9)*np.where(np.isnan(np.array(L)).all(0),np.nan,1))
        fx=np.clip(np.nan_to_num(np.nanmean(tf,0)),-8,8); warm=dict(d,Tw=d['Tw']+fx); frs=share(warm); up=np.exp(.4*np.clip(dz,-1,1)); ws=S[p['id']].get('WTEQ',{})
        m={'station water +4%':mix(N[.04]),'station water +2%':mix(N[.02]),'station water +0%':mix(N[0]),'ECMWF water':ec,'ECMWF water +4%':ec*up,'half and half (+0%)':(mix(N[0])+ec)/2,'half and half (+4%)':(mix(N[.04])+ec*up)/2}
        # the nearest station's own snow: same model there, with its own water and temperature, against its pillow
        x=next((x for k,x in q if x['id'] in S and len(S[x['id']].get('WTEQ',{}))>100),None); near=None
        if x:
            a=fall(x['id'],D); xz=(x['el']-float(z['elev']))/1000; ta=(np.array([S[x['id']].get('TAVG',{}).get(e,np.nan) for e in D],float)-32)/1.8; tm=T.mean(1)-5*xz; f2=np.clip(np.nan_to_num(ta-tm),-8,8); sx=share(dict(d,Tw=(T*w).sum(1)-5*xz+f2,dz=xz)); near=melt(np.where(np.isnan(a),ec,a),sx,tm+f2)
            ob=S[x['id']]['WTEQ']; base=melt(m['station water +4%'],frs,d['Tm']+fx)
        if near is None: continue
        for t in('01-01','02-01','03-01','04-01'):
            dd=f'{y+1}-{t}'; v=ws.get(dd,0)*25.4
            if v<50: continue
            k=min(n-1,(dt.date.fromisoformat(dd)-dt.date(y,10,1)).days-1); o=ob.get(dd); 
            if o is None: continue
            o*=25.4; ra=np.log((o+20)/(near[k]+20)); gap=abs(x['el']-p['el']); fac={f'station + its snow, trust {n}':(base[k]+20)*np.exp(ra*h)-20 for n,h in(('all',1),('half',.5),('fades 300 m',np.exp(-gap/300)),('fades 600 m',np.exp(-gap/600)))}; fac['snow gain only']=np.clip(o,0,None); fac['nearest station itself, model as is']=near[k]*v/max(o,1); R.append(dict(id=p['id'],y=y,v=v,up=p['el']-q[0][1]['el'],el=p['el'],lat=p['lat'],lon=p['lon'],wet=ec.sum(),**{a:melt(b,frs,d['Tm']+fx)[k] for a,b in m.items()},**fac,**{'water x station ratio, its snow':melt(m['station water +4%']*np.exp(ra),frs,d['Tm']+fx)[k],'water x ratio +0%, its snow':melt(m['station water +0%']*np.exp(ra),frs,d['Tm']+fx)[k],'water x root ratio, its snow':melt(m['station water +4%']*np.exp(ra*.5),frs,d['Tm']+fx)[k],'water x ratio capped .4-2, its snow':melt(m['station water +4%']*np.clip(np.exp(ra),.4,2),frs,d['Tm']+fx)[k]}))
v=np.array([r['v'] for r in R]); ids=len({r['id'] for r in R}); print(ids,'stations',len(R),'readings')
def show(n,b):
    print(n,b.sum())
    for a in [a for a in list(R[0])[8:] if a in('station water +4%','station water +0%') or 'snow' in a or 'itself' in a]:
        s=np.array([r[a] for r in R]); e=((s-v)/v)[b]; print('   ',a.ljust(28),'miss %3.0f mean %3.0f lean %+3.0f'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e)))
up=np.array([r['up'] for r in R]); show('all',v>0); show('point over 150 m above nearest station',up>150); show('point over 150 m below',up<-150)
co=np.array([r['wet']>900 for r in R]); show('wet coast (ECMWF over 900 mm by April)',co)

u=sorted({r['id'] for r in R}); I={i:[k for k,r in enumerate(R) if r['id']==i] for i in u}; g=np.random.default_rng(0); E={a:np.array([(r[a]-r['v'])/r['v'] for r in R]) for a in('station water +4%','water x station ratio, its snow','water x root ratio, its snow')}; f=lambda e:np.array([100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e)))]); L=list(E)
for a in L[1:]:
    B=[f(E[a][q])-f(E[L[0]][q]) for _ in range(1000) for q in [np.concatenate([I[i] for i in g.choice(u,len(u))])]]; print(a,'minus now, 95% (miss, mean)',np.percentile(B,[2.5,97.5],0).round(1).T.tolist())
for y in(2023,2024,2025): m=np.array([r['y']==y for r in R]); print(y,m.sum(),[(a[:22],f(E[a][m]).round().tolist()) for a in L])
for i in u: print(i,[(round(R[k]['v']),round(R[k]['station water +4%']),round(R[k]['water x station ratio, its snow'])) for k in I[i]][-4:],round(R[I[i][0]]['up']))
