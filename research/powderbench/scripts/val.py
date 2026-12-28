import json,subprocess,numpy as np,build; build.H=96
from build import *
h=json.loads(subprocess.run(['git','-C','/home/user/snow-forecast','show','origin/history:forecasts/2026-12-26.json'],capture_output=True).stdout)['stations']; ix={s:i for i,s in enumerate(p.id)}
for m in ('ncep_nbm_conus','ecmwf_ifs025'):
    z=np.load(f'fc/{m}_20261226.npz'); E=np.load(f'fc/cell_{m}.npz')['E']; x,t=hourly(z['ph'],z['p'],z['th'],z['t'],96); r=parts(x,t,E)
    for k in (0,1):
        a=[];b=[]
        for s,v in h.items():
            if s in ix and v['models'].get(m) and v['models'][m][0]: a.append(r[k][ix[s],20:44].sum()/25.4); b.append(v['models'][m][0][k])
        a,b=map(np.array,(a,b)); print(m,['water','snow water'][k],len(a),'mine',a.mean().round(3),'live',b.mean().round(3),'r',np.corrcoef(a,b)[0,1].round(3))
