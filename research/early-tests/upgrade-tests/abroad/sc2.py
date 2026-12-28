import numpy as np,pandas as pd,os,pickle,warnings;warnings.filterwarnings('ignore')
P=pd.read_pickle('P.pkl');G=pickle.load(open('G.pkl','rb'));ix={i:n for n,i in enumerate(P.id)}
M=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','dwd_icon','cmc_gem_gdps_15km','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global'];days=pd.date_range('2026-11-01','2026-12-26');NH=120
O=[]
j=pd.read_pickle('jma_snow.pkl');j=j[j.q=='8'].copy();j['d']=pd.to_datetime(j.date);j=j.sort_values(['id','d']);j['v']=j.groupby('id').cum.diff();j=j[j.groupby('id').d.diff().dt.days.eq(1)&(j.v>=0)];O.append(pd.DataFrame(dict(id='J'+j.id,d=j.d,v=j.v,rr=np.nan)))
g=pd.read_pickle('geo.pkl');g=g[g.shneu_manu.notna()];O.append(pd.DataFrame(dict(id='A'+g.station.astype(str),d=pd.to_datetime(g.time.str[:10]),v=g.shneu_manu.clip(lower=0),rr=g.rr.clip(lower=0))))
for f,c in(('imis.pkl','I'),('plot.pkl','P')):
    s=pd.read_pickle(f);s=s[s.HN_1D.notna()];O.append(pd.DataFrame(dict(id=c+s.station_code,d=pd.to_datetime(s.measure_date.str[:10]),v=s.HN_1D,rr=np.nan)))
O=pd.concat(O);O['k']=O.id.map(ix);O=O[O.k.notna()&(O.d>=days[0])].drop_duplicates(['k','d']);O['k']=O.k.astype(int);O['net']=P.net.values[O.k];O['region']=P.region.values[O.k];O['di']=(O.d-days[0]).dt.days
LE=P.elev.values;C={};
for m in M:
    pr=np.full((len(days),len(P),NH+1),np.nan,np.float32);sn=pr.copy()
    for d,dd in enumerate(days):
        ds=str(dd)[:10];mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m;f=[f'fc/{mm}_{ds}_{v}.npz' for v in('precipitation','temperature_2m')]
        if not all(map(os.path.exists,f)):continue
        z=np.load(f[0]);q=np.load(f[1]);t,v=z['t'],z['v'];r0=int(dd.timestamp());st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]];H=r0+np.arange(NH)*3600;a=np.searchsorted(t,H+3600);ok=a<len(t);aa=np.minimum(a,len(t)-1);ok&=st[aa]<=H;hp=v[:,aa]*np.where(ok,3600/(t[aa]-st[aa]),np.nan)
        tt,T=q['t'],q['v'];b=np.clip(np.searchsorted(tt,H+3600),1,len(tt)-1);w=np.clip((H+3600-tt[b-1])/(tt[b]-tt[b-1]),0,1);hT=T[:,b-1]*(1-w)+T[:,b]*w+(G[mm][2]-LE)[:,None]*.0065
        hs=hp/10*np.clip((2.5-hT)/2,0,1)*np.clip(10-.55*hT,8,18)
        for o,h in((pr,hp),(sn,hs)):o[d]=np.c_[np.zeros(len(h)),np.cumsum(h,1)]
    C[m]=(pr,sn)
def fc(m,o,sh,lead,w=1):
    s=o.di.values*24+sh-(lead-1)*24;r=np.floor_divide(s,24);h=(s-r*24+(lead-1)*24).astype(int);ok=(r>=0)&(r<len(days))&(h+24<=NH);r=np.where(ok,r,0);h=np.where(ok,h,0);x=C[m][w];return np.where(ok,x[r,o.k.values,h+24]-x[r,o.k.values,h],np.nan)
if __name__=='__main__':
    for nm,o in [('Hokkaido',O[O.region=='hokkaido']),('Honshu',O[O.region=='honshu']),('Austria',O[O.net=='austria']),('Swiss plots (7 days)',O[O.net=='slfplot']),('Swiss auto (7 days)',O[O.net=='imis'])]:
        y=o.v.values;co={sh:np.corrcoef(*(lambda f:(f[np.isfinite(f)],y[np.isfinite(f)]))(np.mean([fc(m,o,sh,1) for m in M[:3]],0)))[0,1] for sh in range(-30,31,3)};sh=max(co,key=co.get);print('\n##',nm,'stations',o.k.nunique(),'days',o.d.nunique(),str(o.d.max())[:10],'window start',sh,'r',round(co[sh],2),'snow cm obs',y.sum())
        for l in(1,2,3,4):
            X=np.array([fc(m,o,sh,l) for m in M]);u=np.isfinite(X).mean(1)>.6;X=X[u];q=np.isfinite(X).all(0);X=X[:,q];yy=y[q];b=X.mean(0)
            if not len(yy):continue
            f=lambda v:f'{v.sum()/yy.sum():.2f}/{abs(v-yy).sum()/yy.sum():.2f}';el=LE[o.k.values[q]];ks=pd.DataFrame(dict(k=o.k.values[q],y=yy,b=b)).groupby('k').sum();ks=(ks.b/ks.y)[ks.y>=20]
            hi=el>=np.quantile(el,.67);big=yy>=20;print(f' day {l} n {len(yy)} big {big.sum()} AVG fc/obs {f(b)}',*[f'{m[:8]} {f(x)}' for m,x in zip(np.array(M)[u],X)],'| station spread',ks.quantile([.1,.5,.9]).round(2).tolist(),f'| top third by height (>{np.quantile(el,.67):.0f}m) {b[hi].sum()/yy[hi].sum():.2f} rest {b[~hi].sum()/yy[~hi].sum():.2f} | days>=20cm fc/obs {b[big].sum()/max(yy[big].sum(),1):.2f}')
        if o.rr.notna().any():
            r=o[o.rr.notna()];X=np.array([fc(m,r,sh,1,0) for m in M]);q=np.isfinite(X).all(0);print(' rain+snow water fc/obs',round(X.mean(0)[q].sum()/r.rr.values[q].sum(),2))
