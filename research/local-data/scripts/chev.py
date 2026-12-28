import json,numpy as np,datetime as dt,sys
sys.path.insert(0,'py'); import ifs
P=json.load(open('ch/P.json')); f=lambda x:float(x) if x not in(None,'') else np.nan
for Y in(2020,2021):
    a=dt.date(Y,12,1);n=90;days=[(a+dt.timedelta(i)).isoformat() for i in range(n+1)];o0=(a-dt.date(2020,10,1)).days*24; R=[]
    for p in P:
        q=np.array([[f(x) for x in p['d'].get(d,[None]*3)] for d in days[1:]])
        if np.isnan(q[:,1]).mean()>.05: continue
        w=np.where(np.isnan(q[:,2]),q[:,1]*1.0,q[:,2]); share=np.nansum(q[~np.isnan(q[:,2]),1])/max(1,np.nansum(q[:,1]))
        z=np.load(f"ifs/{ifs.idx(p['lat'],p['lon'])}.npz"); s=slice(o0+7,o0+7+n*24); T=(z['temperature_2m'][s]-6.5*(p['el']-float(z['elev']))/1000).reshape(n,24).mean(1); r=np.nan_to_num(z['precipitation'][s]).reshape(n,24).sum(1)
        m=(r*np.clip((2-T)/2,0,1)); A,B=np.nansum(w),m.sum()
        if A<60: continue
        w3=np.nan_to_num(w).reshape(-1,3).sum(1);m3=m.reshape(-1,3).sum(1); R.append((p['el'],A,B,np.corrcoef(w3,m3)[0,1],share))
    R=np.array(R)
    for lo,hi in((0,9999),(0,1400),(1400,3000)):
        j=(R[:,0]>=lo)&(R[:,0]<hi);e=(R[j,2]-R[j,1])/R[j,1];print(Y,f'{lo}-{hi} m n{j.sum()} new snow water Dec-Feb: miss {100*np.median(abs(e)):.0f}% within a third {100*np.mean(abs(e)<1/3):.0f}% lean {100*np.median(e):+.0f}%  3-day match r {np.median(R[j,3]):.2f}  water measured for {100*np.median(R[j,4]):.0f}% of new snow depth')
