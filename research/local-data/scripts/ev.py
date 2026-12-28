# usage: ev.py WINTER  -- scores every source at snow courses
import json,sys,numpy as np,datetime as dt
sys.path.insert(0,'py'); import ifs
Y=int(sys.argv[1]); D0=dt.date(Y,10,1); ND=158; days=[(D0+dt.timedelta(i)).isoformat() for i in range(ND+1)]; off=(D0-dt.date(2020,10,1)).days
P=json.load(open('P.json'));N=json.load(open('N.json'))
def model(p,tz=-8):
    z=np.load(f"ifs/{ifs.idx(p['lat'],p['lon'])}.npz"); a=off*24-tz
    T=z['temperature_2m'][a:a+ND*24].reshape(ND,24).mean(1); R=np.nan_to_num(z['precipitation'][a:a+ND*24]).reshape(ND,24).sum(1)
    return T,R,float(z['elev'])
raw={r['stationTriplet']:r for r in json.load(open('sntl.json'))}; di={d:i for i,d in enumerate(days)}
ST=[]
for n in N:
    F=np.full(ND+1,np.nan);W=F.copy();T=F.copy()
    for e in raw[n['id']]['data']:
        A={'PREC':F,'WTEQ':W,'TAVG':T}.get(e['stationElement']['elementCode'])
        if A is None: continue
        for v in e['values']:
            i=di.get(v['date'][:10])
            if i is not None and v.get('value') is not None: A[i]=v['value']
    if np.isnan(F).mean()>.03: continue
    C=(T-32)/1.8; C[(C<-45)|(C>30)]=np.nan
    f=np.concatenate([[np.nan],np.diff(F)[:-1]]); w=np.diff(W); w=np.where((C[:-1]<1)|np.isnan(C[:-1]),np.nan_to_num(w),0); x=np.maximum(0,f); x[x>=8]=np.nan
    mt,mp,me=model(n); ST.append(dict(n,p=x*25.4,t=C[:-1],mp=mp,mt=mt-6.5*(n['el']-me)/1000))
la=np.array([s['lat'] for s in ST]);lo=np.array([s['lon'] for s in ST]);el=np.array([s['el'] for s in ST]); SP=np.array([s['p'] for s in ST]);STt=np.array([s['t'] for s in ST]);SM=np.array([s['mp'] for s in ST]);SMT=np.array([s['mt'] for s in ST])
def swe(p,t):
    s=0;o=[]
    for a,b in zip(p,t):
        s+= a*np.clip((2-b)/2,0,1); s-=3*max(0,b) ; s=max(s,0); o.append(s)
    return np.array(o)
CS=np.nancumsum(SP,1); CM=np.cumsum(SM,1)
def wmean(X,w):
    ok=~np.isnan(X); a=(w[:,None]*ok).sum(0); return np.where(a>0,np.nansum(X*w[:,None],0)/np.maximum(a,1e-9),np.nan)
BANDS=[0,10,25,50,100,200]
def forecast(p,cfg):
    """returns dict name->SWE series; for station methods, name is (method, mask km)"""
    T,R,me=model(p); T=T-6.5*(p['el']-me)/1000; out={'A':swe(R,T)}
    km=np.hypot((la-p['lat'])*111.2,(lo-p['lon'])*111.2*np.cos(np.radians(p['lat'])))
    pr=None
    if p.get('prism'):
        q=json.load(open(p['prism'])); d=q['data'][off:off+ND]; pp=np.array([max(0,x[1]) if x[1] not in(None,-999) else np.nan for x in d],float)*25.4; pt=(np.array([x[2] for x in d],float)-32)/1.8; pe=q['meta']['elev']*.3048
        # an ACIS day ends in the morning, like the SNOTEL date after; lengths match closely enough for a season
        pt=pt-6.5*(p['el']-pe)/1000; pr=np.nan_to_num(pp); out['D']=swe(pr,pt); g=np.exp(cfg['pg']*(p['el']-pe)/100); out['Dg']=swe(pr*g,pt); out['De']=swe(pr*g,T)
        out['AD']=swe((pr*g+R)/2,(T+pt)/2)
    for m in BANDS:
        ok=np.where(km>=m)[0]; ok=ok[np.argsort(km[ok])]; n=ok[:4]; k=km[n]
        w=1/((k+1)*(1+abs(el[n]-p['el'])/300)); o=np.argsort(-w)[:3]; n,w,k=n[o],w[o],k[o]
        b=wmean(SP[n]*np.exp(.04*(p['el']-el[n])/100)[:,None],w); b=np.where(np.isnan(b),R,b)
        c=wmean(STt[n]-6.5*(p['el']-el[n])[:,None]/1000,w); t=T+.5*np.nan_to_num(np.clip(c-T,-8,8))
        out['B',m]=swe(b,t)
        # scaled model
        n=ok[:cfg['n']];k=km[n]; w=1/((k+cfg['k0'])*(1+abs(el[n]-p['el'])/cfg['z'])); r=np.log((CS[n]+30)/(CM[n]+30)); a=(w[:,None]*r).sum(0)/w.sum(); sh=np.exp(-k.min()/cfg['L'])
        c2=(w[:,None]*np.nan_to_num(STt[n]-SMT[n])).sum(0)/w.sum()
        tt=T+cfg['tf']*np.clip(c2,-8,8)*sh
        cp=np.cumsum(R)+30; q=cp*np.exp(sh*a); q=np.maximum.accumulate(q)-30; 
        cc=np.maximum(0,np.diff(np.concatenate([[0],np.maximum.accumulate(np.maximum(q,0))]))) ; 
        f=np.exp(sh*a[-1]); out['C',m]=swe(R*np.exp(sh*a),tt); out['BC',m]=swe((R*np.exp(sh*a)+b)/2,(t+tt)/2)
        if pr is not None: out['BD',m]=swe((b+pr*g)/2,(t+pt)/2); out['CD',m]=swe((R*np.exp(sh*a)+pr*g)/2,(tt+pt)/2)
    ds=np.sort(km); return out,{m:float(ds[ds>=m][0]) for m in BANDS}
CFG=dict(pg=.04,n=6,k0=10,z=400,L=300,tf=.7)
def score(cfg,PP):
    rows=[]
    for p in PP:
        o,dist=forecast(p,cfg)
        for d,v in p['obs'].items():
            if d not in di or v<100: continue
            i=di[d]-1; rows.append((p['id'],p['el'],v,dist,{k:float(s[min(i,ND-1)]) for k,s in o.items()}))
    return rows
def show(rows,keys):
    for k in keys:
        e=np.array([r[4][k]-r[2] for r in rows if k in r[4]]); v=np.array([r[2] for r in rows if k in r[4]])
        if len(v): print(f"{str(k):12s} n{len(v):4d}  miss {100*np.median(abs(e)/v):5.1f}%  mean {np.mean(abs(e)):5.0f} mm  lean {100*np.median(e/v):+5.1f}%")
import os
for p in P:
    f=f"prism/{p['id'].replace(':','_')}.json"
    if os.path.exists(f) and '"error"' not in open(f).read(80): p['prism']=f
if __name__=='__main__':
    US=[p for p in P if 'prism' in p]; O=[p for p in P if 'prism' not in p]
    for nm,Q in(('US West',US),('AK BC AB YK',O)):
        r=score(CFG,Q); json.dump([(a,b,c,d,{str(k):v for k,v in e.items()}) for a,b,c,d,e in r],open(f'rows_{nm[:2]}_{Y}.json','w'))
        print(nm,len(Q)); show(r,['A','D','Dg','De','AD']+[(x,m) for x in('B','C','BC','BD','CD') for m in BANDS]); print('median real distance after hiding',{m:round(np.median([x[3][m] for x in r])) for m in BANDS})
