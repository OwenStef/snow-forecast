# sunny slopes (SE to SW, 20 degrees and more) on other mountains: half steepness, as on the site, against full. Share of each box's own mean depth
import json,os,datetime as dt,numpy as np
st=lambda H:1+(np.clip(np.exp(.066-.3*np.log(np.maximum(H,5)/100)),1,1.35)-1)*np.clip((H-10)/20,0,1)
R=[]
for p in json.load(open('aso/places.json')):
    Z=[p['Z'][0],p['Z'][2]]
    if not all(os.path.exists(f"metilt/{p['id']}_{z}.json") for z in Z): continue
    q=np.load(f"aso/{p['id']}.npz");A=[json.load(open(f"me/{p['id']}_{z}.json"))['o'] for z in Z];B=[json.load(open(f"metilt/{p['id']}_{z}.json"))['o'] for z in Z];asp=np.degrees(np.arctan2(-q['e'],-q['n']))%360
    for k,d in enumerate(p['days']):
        t=(dt.datetime(int(d[:4]),int(d[4:6]),int(d[6:]),19)-dt.datetime(1970,1,1)).total_seconds()*1e3;a=(q['z']-Z[0])/(Z[1]-Z[0]);v=lambda O,i:np.interp(t,*np.array(O[str(i)]).T)
        ok=np.isfinite(q['sd'][k])&(q['tree']<.1)&(a>=-.1)&(a<=1.1);s=ok&(q['slope']>=20)&(abs(asp-180)<=45)
        if s.sum()<50 or np.nanmean(q['sd'][k][ok])<.4: continue
        c=np.clip((asp[s]-135)/45,0,1.999);C=c.astype(int);c=c-C;n=np.arange(s.sum());b=np.clip(q['slope'][s]/35,0,1);o=q['sd'][k][s]*100;M=q['sd'][k][ok].mean()*100;r=[]
        fl=np.maximum(0,v(A[0],0)*(1-a)+v(A[1],0)*a);W=(fl*st(fl))[ok].mean()
        for O,ix in((A,[4,5,6]),(B,[1,2,3])):
            V=np.array([[v(o_,i) for i in ix] for o_ in O]);P=np.maximum(0,V[0][:,None]*(1-a[s])+V[1][:,None]*a[s]);m=fl[s]*(1-b)+(P[C,n]*(1-c)+P[C+1,n]*c)*b;m=m*st(m);r+=[(m/W-o/M).mean()*100,np.abs(m/W-o/M).mean()*100]
        R.append([p['id'],*r]);print(p['id'],d,s.sum(),'bias, miss, % of the box mean: half',np.round(r[:2],1),'full',np.round(r[2:],1))
g={};[g.setdefault(r[0],[]).append(r[1:]) for r in R];x=np.array([np.mean(v,0) for v in g.values()]);print('mean of',len(x),'places',x.mean(0).round(1),'full is closer in',(x[:,3]<x[:,1]).sum())
