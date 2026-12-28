import sys
from joint import *; from cons import rep as rp
gp=pd.read_parquet('obs/ghcn.parquet'); gp=gp[(gp.ELEMENT=='PRCP')&gp.ID.isin(ix)]; pr=pd.Series(gp.DATA_VALUE.values/254.,index=pd.MultiIndex.from_arrays([gp.ID.map(ix).values,pd.to_datetime(gp.DATE.astype(str))])); pr=pr[~pr.index.duplicated()]
gs=pd.read_parquet('obs/ghcn.parquet'); gs=gs[(gs.ELEMENT=='SNOW')&gs.ID.isin(ix)]; h=pd.to_numeric(gs.OBS_TIME,errors='coerce').fillna(700).values; hr=np.round(h//100+(h%100)/60)
i0=gs.ID.map(ix).values; dt0=pd.to_datetime(gs.DATE.astype(str)); u0=(dt0+pd.to_timedelta(hr+np.where(p.lon.values[i0]<-114.5,8,7),unit='h')-pd.Timedelta('24h')).values.astype('datetime64[s]').astype('int64')
U=pd.Series(u0,index=pd.MultiIndex.from_arrays([i0,dt0])); U=U[~U.index.duplicated()]; key=pd.MultiIndex.from_arrays([d.i,d.day]); d['u']=U.reindex(key).values; d['pr']=pr.reindex(key).values
z=np.load('fc/up.npz'); e=np.load('fc/st_ecmwf_ifs025.npz'); t=z['t']; tp=e['t']; G=np.load('fc/st_ncep_gfs013.npz'); cg=np.concatenate([np.zeros((len(G['p']),1)),np.cumsum(np.nan_to_num(G['p']),1)],1); jg=np.searchsorted(G['t'],tp); g3=np.where((jg>=2)&(jg+1<cg.shape[1]),cg[:,np.minimum(jg+1,cg.shape[1]-1)]-cg[:,np.maximum(jg-2,0)],0); w3=np.where(np.isfinite(e['p']),e['p'],g3)
UP={'t7':z['temperature_700hPa'],'t5':z['temperature_500hPa'],'rh':z['relative_humidity_700hPa'],'ws':np.hypot(z['wind_u_component_700hPa'],z['wind_v_component_700hPa'])}
j=np.searchsorted(t,d.u.values); jp=np.searchsorted(tp,d.u.values); ii=d.i.values; num={k:np.zeros(len(d)) for k in UP}; W_=np.zeros(len(d))
for k in range(1,9):
    q=np.minimum(j+k,len(t)-1); qp=np.minimum(jp+k,len(tp)-1); w=w3[ii,qp]+.01; W_+=w
    for n in UP: num[n]+=w*UP[n][ii,q]
for n in UP: d[n]=num[n]/W_
E1=['r0']; E2=['r0','t7','t5','rh','ws','lws','z']
d['lws']=np.log(d.ws+1); d['ro']=d.y/d.pr; ok=d.r0.notna()&d.t7.notna(); d=d[ok].reset_index(drop=True)
def tr(t): return t[(t.pr>=.1)&(t.y>=.5)&(t.S/t.W>.9)&t.ro.between(2,40)]
def fit(n,t):
    t=tr(t); y=np.log(t.ro)
    if n=='R2': m=HG(max_iter=150,min_samples_leaf=80,learning_rate=.05,l2_regularization=10,random_state=0).fit(t[E2],y,sample_weight=t.pr.clip(upper=1)); return lambda q:np.exp(m.predict(q[E2]))
    c=E2 if n=='R1' else ['r0','z']; X=np.c_[np.ones(len(t)),t[c],t[c]**2]; sd=X.std(0)+1e-9; sd[0]=1; w=np.sqrt(t.pr.clip(upper=1).values); b=np.linalg.lstsq((X/sd)*w[:,None],y*w,rcond=None)[0]/sd; return lambda q:np.exp(np.c_[np.ones(len(q)),q[c],q[c]**2]@b)
a,b=d[d.win==0].reset_index(drop=True),d[d.win==1].reset_index(drop=True); T=tr(a); print('training days',len(T),'measured ratio',T.ro.describe().round(1).to_dict(),'today',T.r0.mean().round(1)); print('corr with measured ratio',{c:round(np.corrcoef(np.log(T.ro),T[c])[0,1],2) for c in E2})
def ap(t,f): return t.I.values*np.clip(f(t),4,30)/t.r0.values
for l,te in(('24-25',a),('25-26',b)):
    if l=='25-26' and len(sys.argv)<2: break
    for n in('R3','R1','R2'):
        c=np.zeros(len(te))
        for q in range(5): k=(te.fold==q).values; c[k]=ap(te[k],fit(n,a[a.fold!=q]))
        rp(n+' '+l,te.y.values,te.I.values,c,te.u.values//86400)
        v=tr(te); lr=np.log(v.ro); 
        pv=np.log(np.clip(c/te.I.values*te.r0.values,2,40))[v.index]; print('    ratio miss (log)',round(abs(np.log(v.r0)-lr).mean(),3),'->',round(np.nanmean(abs(pv-lr)),3))
