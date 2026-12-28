import json,numpy as np,sys,datetime as dt
sys.path.insert(0,'py'); import ifs
N=json.load(open('N.json')); ND=520; D0=dt.date(2020,10,1); di={(D0+dt.timedelta(i)).isoformat():i for i in range(ND)}
R={r['stationTriplet']:r for r in json.load(open('sntl.json'))};R2={r['stationTriplet']:r for r in json.load(open('sntl_d.json'))}
el=np.array([n['el'] for n in N]);la=np.array([n['lat'] for n in N]);lo=np.array([n['lon'] for n in N])
def ser(k,e,src):
    a=np.full(ND,np.nan)
    for x in src.get(k,{}).get('data',[]):
        if x['stationElement']['elementCode']==e:
            for v in x['values']:
                i=di.get(v['date'][:10])
                if i is not None and v.get('value') is not None: a[i]=v['value']
    return a
PR,WT,TA,SD=[np.array([ser(n['id'],e,s) for n in N]) for e,s in(('PREC',R),('WTEQ',R),('TAVG',R),('SNWD',R2))]
TA=(TA-32)/1.8; TA[(TA<-45)|(TA>30)]=np.nan
dif=lambda A:np.concatenate([np.full((len(A),1),np.nan),np.diff(A,axis=1)],1)
dP=dif(PR)*25.4; dW=dif(WT)*25.4; dS=dif(SD)*2.54
es=lambda t:6.1078*np.exp(17.08*t/(234.2+t))
def wet(t,td):
    e=es(td); w=t-(t-td)*.35
    for _ in range(6): f=es(w)-.00066*850*(t-w)-e; w=w-f/(es(w)*17.08*234.2/(234.2+w)**2+.00066*850)
    return w
M=np.full((len(N),ND),np.nan);MW=M.copy();MF=M.copy();ME=np.empty(len(N)); MT=M.copy()
for i,n in enumerate(N):
    ix=ifs.idx(n['lat'],n['lon']); z=np.load(f'ifs/{ix}.npz'); td=np.load(f'td/{ix}.npy'); sf=np.load(f'sf/{ix}.npy'); L=min(ND,len(td)//24-1); tz=8 if n['lon']<-114 else 7
    if ':AK:' in n['id']: tz=9
    s=slice(tz,tz+L*24); T=z['temperature_2m'][s].reshape(L,24);P=np.nan_to_num(z['precipitation'][s]).reshape(L,24)+.002;Q=td[s].reshape(L,24);F=np.nan_to_num(sf[s]).reshape(L,24)
    ME[i]=float(z['elev']); MT[i,:L]=T.mean(1); w=P/P.sum(1,keepdims=True); M[i,:L]=(T*w).sum(1); MW[i,:L]=(np.minimum(T,Q)*w).sum(1); MF[i,:L]=np.clip(F.sum(1)/P.sum(1),0,1)
np.savez('phase.npz',dP=dP,dW=dW,dS=dS,TA=TA,M=M,MD=MW,MF=MF,ME=ME,MT=MT,el=el,la=la,lo=lo,SD=SD)
print(np.nanmean(dP>5),ME[:3],np.nanmean(MF[dP>5]))
