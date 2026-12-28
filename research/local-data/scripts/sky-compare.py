import json,glob,re,csv,datetime as dt,numpy as np,subprocess
S=json.load(open('/tmp/w/lw/st.json')); M=dict(ta='temperature_2m',td='dew_point_2m',p='precipitation',sf='snowfall_water_equivalent',sw='shortwave_radiation',cc='cloud_cover'); X={};
for s in S:
    for y in(2022,2024):
        z=np.load(f'/tmp/w/lw/ec_{s}_{y}.npz'); raw={k:np.nan_to_num(z[v].astype(float)).tolist() for k,v in M.items()}; raw['sn']=raw.pop('sf'); n=len(raw['ta']); wk=[k for k in z.files if 'wind' in k]; raw['vw']=[1.]*n; raw['dw']=[0.]*n; raw['elev']=float(z['elev']); X[f'{s}_{y}']=dict(raw=raw,el=S[s][2],tz=1,t0=int(z['t0'])*3600000)
json.dump(X,open('/tmp/w/lw/ec.json','w')); subprocess.run(['node','/tmp/w/lw/force.mjs'],check=True); F=json.load(open('/tmp/w/lw/f.json'))
ob={}
for s in S:
    d={}
    if s=='SOD':
        for f in glob.glob('/tmp/w/lw/fmi_*.txt'):
            for t,v in re.findall(r'<BsWfs:Time>([^<]+)Z</BsWfs:Time>\s*<BsWfs:ParameterName>LWIN_1MIN</BsWfs:ParameterName>\s*<BsWfs:ParameterValue>([^<]+)<',open(f).read()): d[int(dt.datetime.fromisoformat(t+'+00:00').timestamp())]=(float(v),np.nan,np.nan)
    else:
        for r in csv.DictReader(open(f'/tmp/w/lw/{s.lower()}.csv'),delimiter=';'):
            y=int(r['reference_timestamp'][6:10])
            if y in(2022,2023,2024,2025) and r['oli000h0']: d[int(dt.datetime.strptime(r['reference_timestamp']+'+0000','%d.%m.%Y %H:%M%z').timestamp())]=tuple(float(r[k] or 'nan') for k in('oli000h0','tre200h0','ure200h0'))
    ob[s]=d
S.pop('GUT',None); [F.pop(k) for k in list(F) if k[:3]=='GUT']
es=lambda t:6.1078*np.exp(17.08*t/(234.2+t)); R=[]
for k,f in F.items():
    s,y=k.split('_'); t0=X[k]['t0']//1000
    for i in range(24*31,len(f['ta'])): # November to May
        o=ob[s].get(t0+i*3600)
        if o and 80<o[0]<500: R.append((list(S).index(s),int(y),f['ta'][i],f['rh'][i],f['ilwr'][i],min(1,X[k]['raw']['cc'][i]/100),*o))
R=np.array(R); st,y,ta,rh,il,c,L,to,ro=R.T; ro=ro/100; np.save('/tmp/w/lw/R.npy',R)
def form(t,r,o,p,a=.23,b=.484):
    T=t+273.15; cl=a+b*(np.clip(r,.01,1)*es(t)*100/T)**.125; return (cl*(1-c**p)+o*c**p)*5.67e-8*T**4
print('hours',len(R),'copy of the page formula differs by',np.abs(form(ta,rh,.976,2)-il).max().round(3),'| page air minus measured %.2f C'%np.nanmean(ta-to),'mean cloud %.2f'%c.mean())
al=st!=list(S).index('SOD'); J=lambda *n:np.isin(st,[list(S).index(x) for x in n])
def row(n,x):
    q=lambda m:'%5.1f/%2.0f'%(np.nanmean((x-L)[m]),np.nanmean((x-L)[m]**2)**.5); print(n.ljust(30),'Alps',q(al),'| 2022-23',q(al&(y==2022)),'2024-25',q(al&(y==2024)),'| clear',q(al&(c<.05)),'mid',q(al&(c>=.05)&(c<.95)),'overcast',q(al&(c>=.95)),'| Finland',q(~al),'overcast',q(~al&(c>=.95)))
print('mean error / typical error, W/m2')
for n,o,p in(('page now',.976,2),('.88 squared',.88,2),('.88 straight',.88,1),('.92 squared',.92,2),('.94 squared',.94,2),('.90 squared',.90,2)):
    row(n,form(ta,rh,o,p)); 
    if o in(.976,.88): row('   with measured air',form(to,ro,o,p))
print('by station, page now and .88 squared, and best overcast value on squared cloud')
for i,s in enumerate(S):
    m=st==i
    if not m.any(): print(s,'none'); continue
    b=[np.sqrt(np.mean((form(ta,rh,o,2)-L)[m]**2)) for o in np.arange(.8,1.01,.01)]; b0=[abs(np.mean((form(ta,rh,o,2)-L)[m])) for o in np.arange(.7,1.01,.01)]; print(s,int(S[s][2]),'m n%d'%m.sum(),'%.0f/%.0f'%((il-L)[m].mean(),((il-L)[m]**2).mean()**.5),'%.0f'%(form(ta,rh,.88,2)-L)[m].mean(),'lowest error at %.2f, no bias at %.2f'%(.8+.01*np.argmin(b),.7+.01*np.argmin(b0)))
print('page air minus measured, C: station, ground height minus model height, all, daytime (10-15 UTC), night (22-4 UTC), December-February')
hr=[]; mo=[]
for k,f in F.items():
    s,y0=k.split('_'); t0=X[k]['t0']//1000
    for i in range(24*31,len(f['ta'])):
        o=ob[s].get(t0+i*3600)
        if o and 80<o[0]<500: d=dt.datetime.fromtimestamp(t0+i*3600,dt.timezone.utc); hr.append(d.hour); mo.append(d.month)
hr=np.array(hr); mo=np.array(mo); d=ta-to
for i,s in enumerate(S):
    m=st==i
    if s!='SOD': print(s,'%+.0f m'%(S[s][2]-X[s+'_2024']['raw']['elev']),*['%+.1f'%np.nanmean(d[m&q]) for q in(m,(hr>=10)&(hr<=15),(hr>=22)|(hr<=4),np.isin(mo,(12,1,2)))])
