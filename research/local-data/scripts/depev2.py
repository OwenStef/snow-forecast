import json,numpy as np,datetime as dt,sys
sys.path.insert(0,'py'); import ifs
D0=dt.date(2020,10,1); res={};DD=None
def load(r,tz):
    P=json.load(open(f'dep/{r}.json')); out=[]
    for p in P:
        z=np.load(f"ifs/{ifs.idx(p['lat'],p['lon'])}.npz"); e=float(z['elev']); p['m']={}
        for Y in(2020,2021):
            o=(dt.date(Y,10,1)-D0).days; a=o*24-tz; n=151; T=z['temperature_2m'][a if a>0 else 0:a+n*24]; R=np.nan_to_num(z['precipitation'][max(a,0):a+n*24])
            if a<0: T=np.concatenate([np.full(-a,T[0]),T]); R=np.concatenate([np.zeros(-a),R])
            T=T.reshape(n,24).mean(1)-6.5*(p['el']-e)/1000; R=R.reshape(n,24).sum(1)
            if r=='ne':
                q=json.load(open(f"prism/ne_{p['id']}.json")); c=q['meta']['elev']*.3048; x=np.array([v if v is not None and v>=0 else np.nan for _,v in q['data'][o+1:o+1+n]],float)*25.4*np.exp(.04*(p['el']-c)/100); R=np.where(np.isnan(x),R,x)
            s=0
            for i in range(n):
                s=max(0,s+R[i]*np.clip((2-T[i])/2,0,1)-max(0,T[i])); d=(dt.date(Y,10,1)+dt.timedelta(i+1)).isoformat()
                if d in p['obs']: p['m'][d]=s
        out.append(p)
    return out
rng=np.random.default_rng(0); med=lambda e:100*np.median(np.abs(e))
def calc(P,Y,rho,L,mask):
    la,lo,el=[np.array([p[k] for p in P]) for k in('lat','lon','el')]; out=[]
    for d in(DD or[f'{Y+1}-01-01',f'{Y+1}-02-01',f'{Y+1}-03-01']):
        if not d.startswith(str(Y+1)): continue
        O=np.array([p['obs'].get(d,np.nan) for p in P]);M=np.array([p['m'].get(d,np.nan) for p in P])/rho[d[5:]]*100
        for i in range(len(P)):
            if not O[i]>=20: continue
            km=np.hypot((la-la[i])*111.2,(lo-lo[i])*111.2*np.cos(np.radians(la[i]))); km[i]=1e9; km[np.isnan(O)]=1e9; km[km<mask]=1e9
            n=np.argsort(km)[:6]; w=1/((km[n]+10)*(1+abs(el[n]-el[i])/200)); w/=w.sum()
            f=np.exp((w*np.log((O[n]+10)/(M[n]+10))).sum()*np.exp(-km[n].min()/L)); out.append((i,O[i],M[i],(M[i]+10)*f-10,(w*O[n]).sum(),km[n].min()))
    return np.array(out)
for r,nm,tz in(('ch','Switzerland',1),('jp','Japan',9),('ne','Northeast, PRISM',-5)):
    P=load(r,tz)
    rho={}
    for md in('01-01','02-01','03-01'):
        t=[(p['m'][d],p['obs'][d]) for p in P for d in p['obs'] if d=='2021-'+md and p['obs'][d]>=20]; rho[md]=round(100*np.median([a/b for a,b in t]))
    print(f'\n{nm}: {len(P)} stations, density by date {rho}')
    for Y in(2020,2021):
        for md in('01-01','02-01','03-01',None):
            DD=[f'{Y+1}-{md}'] if md else None
            for mask in((0,) if md else(0,25)):
                x=calc(P,Y,rho,50,mask); e=(x[:,2:5]-x[:,1:2])/x[:,1:2]; ids=np.unique(x[:,0]); g=[np.where(x[:,0]==u)[0] for u in ids]
                b=[(lambda j:med(e[j,1])-med(e[j,0]))(np.concatenate([g[k] for k in rng.integers(0,len(g),len(g))])) for _ in range(300)]
                print(f"  {Y}-{Y-1999} {md or 'all'} hidden {mask} km n{len(x)}: "+'  '.join(f"{k} {med(e[:,i]):.0f}% (third {100*np.mean(abs(e[:,i])<1/3):.0f}%, lean {100*np.median(e[:,i]):+.0f}%)" for i,k in enumerate('ARN'))+f"  R-A {np.percentile(b,2.5):.0f} to {np.percentile(b,97.5):.0f}")
