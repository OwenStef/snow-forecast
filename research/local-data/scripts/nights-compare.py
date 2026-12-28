import json,csv,os,datetime as dt,numpy as np
S=json.load(open('t/st.json')); R=[]
for s,(a,o,h,ex) in S.items():
    if not os.path.exists(f't/{s}.npz'): continue
    z=np.load(f't/{s}.npz'); t0=int(z['t0'])*3600; n=len(z['temperature_2m']); dz=(h-float(z['elev']))/1000; ob=np.full(n,np.nan)
    for r in csv.DictReader(open(f't/{s}.csv'),delimiter=';'):
        if r['reference_timestamp'][6:10] in('2024','2025') and r['tre200h0']:
            i=(int(dt.datetime.strptime(r['reference_timestamp']+'+0000','%d.%m.%Y %H:%M%z').timestamp())-t0)//3600
            if 0<=i<n: ob[i]=float(r['tre200h0'])
    e=z['temperature_2m']-ob; hr=np.arange(n)%24; c=z['cloud_cover']
    if np.isfinite(e).sum()<2000: continue
    f=lambda m:np.nanmean(e[m]); R.append((s,h,dz,f(hr>=0),f((hr>=10)&(hr<=15)),f((hr>=22)|(hr<=4)),f(c>90),f(c<20),ex))
print('model air at its own ground minus station air, then with 5 C/km'); 
for r in sorted(R,key=lambda r:r[2]): print(r[0],int(r[1]),'%+.2f km raw %+.1f | 5/km: all %+.1f day %+.1f night %+.1f cloudy %+.1f clear %+.1f'%(r[2],r[3],*[x-5*r[2] for x in r[3:8]]),r[8][:20])
A=np.array([r[1:8] for r in R]); 
for n,m in(('stations below model ground',A[:,1]<-.1),('within 100 m',abs(A[:,1])<=.1),('0.1 to 0.5 km above',(A[:,1]>.1)&(A[:,1]<=.5)),('over 0.5 km above',A[:,1]>.5)): print(n,m.sum(),'all/day/night/cloudy/clear',(A[m][:,2:]-5*A[m][:,1:2]).mean(0).round(1))

