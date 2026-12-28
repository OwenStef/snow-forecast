from score import *
p=pd.read_csv('points.csv').set_index('id'); MO=[11,12,1,2,3,4]
o,T,R,P=load('air'); el=p.elev.loc[o.STATION].values.astype(float); k=np.isfinite(T[:,0])&o.hour.dt.month.isin(MO).values; o,T,R,P,el=o[k].reset_index(drop=True),T[k],R[k],P[k],el[k]
W=wb(T,R,el); Wn=T-(T-W)[...,:1]; A={'AIR':wavg(share(T,1.5,2),W1),'WET':wavg(share(W,1,2),W1),'NBMhum':wavg(share(Wn,1,2),W1)}
Tm=wavg(T,W1); wt=winter(o.hour).values; mo=o.hour.dt.month.values; sn=(o.kind=='S').values; ot=o['T'].values
# ceiling: the same rules on the airport's own temperature and dew point
rho=100*np.exp(17.67*o.Td/(o.Td+243.5)-17.67*ot/(ot+243.5)).values; Wo=wb(ot[:,None].astype('f4'),rho[:,None].astype('f4'),el)[:,0]; A['obsAIR']=share(ot,1.5,2); A['obsWET']=share(Wo,1,2)
base=(ot>=-3)&(ot<=6); per=o.groupby('STATION').STATION.transform('size').values
S={'base':base,'obs -1..4':(ot>=-1)&(ot<=4),'fcst avg T -1..4':(Tm>=-1)&(Tm<=4),'all hours':ot>-99,'above 1000 m':base&(el>1000),'above 1500 m':base&(el>1500),'below 1000 m':base&(el<=1000),'interior (E of -118)':base&(o.lon.values>-118),'coast/Cascades W of -118':base&(o.lon.values<=-118),'models agree wet (P>.1mm)':base&(wavg(P,W1)>.1),'gauge wet (P>0)':base&(o.P.values>0)}
def one(m,wn):
    n=sum(m); d=lambda b,a='AIR':100*(((A[b]>=.5)==sn)[m].mean()-((A[a]>=.5)==sn)[m].mean()); won=lambda b:sum(((A[b]>=.5)==sn)[m&(mo==x)].mean()>((A['AIR']>=.5)==sn)[m&(mo==x)].mean() for x in MO); dr=lambda b:A[b][m].mean()-sn[m].mean()
    return dict(n=n,air=100*((A['AIR']>=.5)==sn)[m].mean(),WET=d('WET'),won=won('WET'),NBMhum=d('NBMhum'),wonN=won('NBMhum'),driftAIR=dr('AIR'),driftWET=dr('WET'),driftN=dr('NBMhum'),obsW_minus_obsA=d('obsWET','obsAIR'),obsA=100*((A['obsAIR']>=.5)==sn)[m].mean())
q=pd.DataFrame({(s,w):one(m&(wt==w),w) for s,m in S.items() for w in(2025,2026)}).T; print(q.round(3).to_string())
b=base&np.isin(wt,(2025,2026)); print('two winters pooled, by month'); print(pd.DataFrame({k:pd.Series((A[k][b]>=.5)==sn[b]).groupby(mo[b]).mean() for k in('AIR','WET','NBMhum')}).loc[MO].round(4).T.to_string()); print('drift pooled',{k:round(A[k][b].mean()-sn[b].mean(),4) for k in('AIR','WET','NBMhum')})
# equal weight per station
for w in(2025,2026):
    m=base&(wt==w); g=pd.DataFrame({k:(A[k][m]>=.5)==sn[m] for k in('AIR','WET','NBMhum')}).groupby(o.STATION.values[m]); z=g.mean()[g.size()>=20]; print(w,'per-station mean',z.mean().round(4).to_dict(),'stations better/worse with WET',(z.WET>z.AIR).sum(),(z.WET<z.AIR).sum())
    # each model alone
    print('  model alone, WET-AIR pts:',[round(100*(((share(W[m,j],1,2)>=.5)==sn[m])[np.isfinite(W[m,j])].mean()-((share(T[m,j],1.5,2)>=.5)==sn[m])[np.isfinite(W[m,j])].mean()),2) for j in range(11)])
    print('  mean T error by model:',[round(float(np.nanmean(T[m,j]-ot[m])),2) for j in range(11)],' RH error:',[round(float(np.nanmean(R[m,j]-rho[m])),1) for j in range(11)])
