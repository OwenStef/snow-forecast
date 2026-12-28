# sunny slopes (southeast to southwest, 20 degrees and more) at half, three quarters and full steepness, against lidar on tuning squares
import numpy as np,json,datetime as dt,os
d=dict(np.load('rows_all.npz'));fl=d.pop('flights');st=lambda H:1+(np.clip(np.exp(.066-.3*np.log(np.maximum(H,5)/100)),1,1.35)-1)*np.clip((H-10)/20,0,1)
import sys
lock=len(sys.argv)>1
i=(d['half']==int(lock))&((d['win']>=2024)==lock)&(d['tree']<.1)&(d['slope']>=20)&(abs(d['asp']-180)<=45)&(d['z']<=2350)&(d['z']>=1750);D={k:v[i] for k,v in d.items()};R=[]
for f in np.unique(D['fl']):
    j=D['fl']==f;q=dt.date.fromisoformat(fl[f]);y=q.year-(q.month<9);t=(dt.datetime(q.year,q.month,q.day,19)-dt.datetime(1970,1,1)).total_seconds()*1e3;r=[]
    if D['obs'][j].mean()<40: continue
    for real in(None,'35'):
        try:
            O=[json.load(open(f'm/{y}_{z}_35.json' if real is None else f'mtilt/{y}_{z}_{real}.json'))['o'] for z in(1900,2200)]
        except FileNotFoundError: r+=[np.nan]*2;continue
        k=[4,5,6] if real is None else [1,2,3];V=np.array([[np.interp(t,*np.array(o[str(n)]).T) for n in [0]+k] for o in O]);a=(D['z'][j]-1900)/300;P=np.maximum(0,V[0][:,None]*(1-a)+V[1][:,None]*a);c=np.clip((D['asp'][j]-135)/45,0,1.999);C=c.astype(int);c=c-C;n=np.arange(len(a));S=P[1+C,n]*(1-c)+P[2+C,n]*c;b=np.clip(D['slope'][j]/35,0,1);m=P[0]*(1-b)+S*b;m=m*st(m);o=D['obs'][j];r+=[(m-o).mean()/o.mean()*100,np.abs(m-o).mean()/o.mean()*100]
    R.append(r);print(fl[f],j.sum(),round(D['obs'][j].mean()),'bias %, miss %: half',np.round(r[:2],1),'full',np.round(r[2:],1))
R=np.array(R);k=~np.isnan(R).any(1);print('mean where all three ran',k.sum(),R[k].mean(0).round(1))
