import json,csv,os,datetime as dt,numpy as np
S=json.load(open('t/st.json')); X=[];G=[]
sm=lambda v,k:np.convolve(v,np.ones(k)/k,'full')[:len(v)]
for s,(a,o,h,ex) in S.items():
    z=np.load(f't/{s}.npz'); t0=int(z['t0'])*3600; n=len(z['temperature_2m']); dz=(h-float(z['elev']))/1000; ob=np.full(n,np.nan)
    for r in csv.DictReader(open(f't/{s}.csv'),delimiter=';'):
        if r['reference_timestamp'][6:10] in('2024','2025') and r['tre200h0']:
            i=(int(dt.datetime.strptime(r['reference_timestamp']+'+0000','%d.%m.%Y %H:%M%z').timestamp())-t0)//3600
            if 0<=i<n: ob[i]=float(r['tre200h0'])
    T=z['temperature_2m']; hr=(np.arange(n)+.6)%24; c=z['cloud_cover']/100; k=np.isfinite(ob)&(np.arange(n)>24)
    day=np.clip(np.cos((hr-13)/24*2*np.pi)*2+.2,0,1) # about 9 to 17 local
    X.append(np.c_[(T-5*dz-ob)[k],day[k],c[k],np.full(k.sum(),dz),(sm(1-c,6))[k],np.full(k.sum(),any(w in ex for w in('crest','slope','pass','orient','height'))),np.full(k.sum(),len(G)),(np.arange(n)[k]//24)]); G.append(s)
A=np.concatenate(X); e,day,c,dz,cl6,sl,g,d=A.T; m=sl==1; print('slope, pass and crest stations',len(set(g[m])))
def fit(F,m): B=np.linalg.lstsq(F[m],e[m],rcond=None)[0]; return B
N=1-day; F1=np.c_[np.ones(len(e)),N,N*cl6]; F2=np.c_[F1,dz]
for n,F in(('constant',F1[:,:1]),('night',F1[:,:2]),('night and clear',F1),('+dz',F2)):
    r=[]; 
    for f in range(4): # stations left out
        te=m&(g%4==f); B=fit(F,m&(g%4!=f)); r.append(e[te]-F[te]@B)
    r=np.concatenate(r); print(n,fit(F,m).round(2),'left out: rms %.2f'%r.std(),'| before mean %.2f rms %.2f'%(e[m].mean(),np.sqrt((e[m]**2).mean())))
B=fit(F1,m); v=~m; print('plains, valleys, basins',len(set(g[v])),'before %.2f after %.2f'%(e[v].mean(),(e[v]-F1[v]@B).mean()))
