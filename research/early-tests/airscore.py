import numpy as np,pandas as pd,glob,os
from score import N,WEST
A=pd.read_pickle('A.pkl');z=np.load('airobs.npz');t0=z['t'][0];M=[m for m in N]
west=A.region.isin(WEST).values
days=[str(d)[:10] for d in pd.date_range(os.environ['START'],os.environ['END'],freq='D')]
def get(m,d,v):
    mm='dwd_icon_global_native' if m=='dwd_icon' and d>'2026-11-30' else m
    if m=='nws':
        f=f"nd/{'sky' if v=='c' else 'wspd'}_{d}.npz"; 
        if not os.path.exists(f): return None
        q=np.load(f);return q['t'],q['v']
    L=['cloud_cover'] if v=='c' else (['wind_speed_10m'] if os.path.exists(f'fc/{mm}_{d}_wind_speed_10m.npz') else ['wind_u_component_10m','wind_v_component_10m'])
    fs=[f'fc/{mm}_{d}_{x}.npz' for x in L]
    if not all(map(os.path.exists,fs)): return None
    q=[np.load(f) for f in fs]; return q[0]['t'],(q[0]['v'] if len(q)==1 else np.hypot(q[0]['v'],q[1]['v']))
for v,on in (('c','C'),('w','W')):
    ob=z[on]; res={}
    for ld,(h0,h1) in {1:(12,30),2:(36,54),3:(60,72)}.items():
        ms=[m for m in M if not(ld>1 and m=='ncep_hrrr_conus')]; F={m:[] for m in ms};Y=[];R=[]
        for d in days:
            r0=int(pd.Timestamp(d).timestamp()); T=np.arange(r0+h0*3600,r0+h1*3600+1,6*3600); g={m:get(m,d,v) for m in ms}
            if any(x is None for x in g.values()): continue
            T=[t for t in T if all((x[0]==t).any() for x in g.values()) and (t-t0)//3600<ob.shape[1]]
            for t in T:
                Y.append(ob[:,(t-t0)//3600]);R.append(np.arange(len(A)))
                for m in ms: F[m].append(g[m][1][:,np.where(g[m][0]==t)[0][0]])
        Y=np.concatenate(Y);R=np.concatenate(R);F={m:np.concatenate(f) for m,f in F.items()}
        for nm,sl in (('West',west[R]),('Idaho',(A.region=='idaho').values[R])):
            ok=sl&np.isfinite(Y)&np.all([np.isfinite(f) for f in F.values()],0); y=Y[ok]
            G={N[m]:f[ok] for m,f in F.items()};G['AVG']=np.mean([f for n,f in G.items() if n!='NWS'],0)
            k=1 if v=='c' else 2.237
            print({'c':'SKY %','w':'WIND mph'}[v],nm,'day',ld,'n',ok.sum(),' '.join(f'{n}:{np.abs(f-y).mean()*k:.1f}/{(f-y).mean()*k:+.1f}/r{np.corrcoef(f,y)[0,1]:.2f}' for n,f in sorted(G.items(),key=lambda q:np.abs(q[1]-y).mean())))
