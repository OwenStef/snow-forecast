import numpy as np,pandas as pd
for m in ('ecmwf_ifs025','dwd_icon_global_native','meteofrance_arpege_world025'):
    r=np.load(f'fc/{m}_run.npz'); s=np.load(f'fc/{m}_chk.npz'); S=pd.DataFrame(s['v'].T,index=s['t']); S=S[~S.index.duplicated()]; o=np.r_[0,np.cumsum(r['n'])]
    dt={'ecmwf_ifs025':10800,'dwd_icon_global_native':3600,'meteofrance_arpege_world025':3600}[m]
    for lag in(-1,0,1,2):
        A=[];B=[]
        for i,k in enumerate(r['keys']):
            if str(k)<'2026-12-06': continue
            t=r['t'][o[i]:o[i+1]]; v=r['v'][:,o[i]:o[i+1]]; step=np.diff(t)[0]
            for j in range(0,4):
                q=t[j]+lag*step
                if q in S.index: A.append(v[:,j]); B.append(S.loc[q].values)
        A=np.array(A);B=np.array(B); g=np.isfinite(A)&np.isfinite(B); print(m,lag,round(np.abs(A[g]-B[g]).mean(),2),g.sum(), 'step h',step/3600)
