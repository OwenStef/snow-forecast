import numpy as np,pandas as pd,os
P=pd.read_pickle('P.pkl');o=pd.read_pickle('/root/bt/ab_obs.pkl');o=o[(o.el=='PRCP')&(o.q=='')];o['k']=o.id.map({i:n for n,i in enumerate(P.id)});o['src']=o.s
M=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','dwd_icon','cmc_gem_gdps_15km','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global'];days=pd.date_range('2026-09-25','2026-12-16');D0=days[0]
C={}
for m in M:
    a=np.full((len(days),len(P),97),np.nan)
    for d,dd in enumerate(days):
        ds=str(dd)[:10];mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m;f=f'fc/{mm}_{ds}_precipitation.npz'
        if not os.path.exists(f):continue
        z=np.load(f);t=z['t'];v=z['v'];r0=int(dd.timestamp());c=np.cumsum(np.nan_to_num(v),1);h=np.r_[0,(t-r0)/3600] if t[0]>r0 else (t-r0)/3600;c=np.c_[np.zeros(len(v)),c] if t[0]>r0 else c-c[:,:1]
        g=np.arange(97);
        for k in range(len(v)):a[d,k]=np.interp(g,h,c[k],right=np.nan)
    C[m]=a
o['di']=(pd.to_datetime(o.date)-D0).dt.days;o['jp']=o.region if 'region' in o else P.region.values[o.k];o['G']=np.where(o.jp.isin(['hokkaido','honshu']),o.jp,np.where(o.jp=='scandinavia','scandinavia','alps+spain'));y=o.v.values/10
def fc(m,sh,lead):  # window starts sh hours after 00Z of the obs date
    st=o.di.values*24+sh-(lead-1)*24;r=np.floor_divide(st,24);h=(st-r*24+(lead-1)*24).astype(int);ok=(r>=0)&(r<len(days))&(h+24<=96);r=np.where(ok,r,0);h=np.where(ok,h,0);k=o.k.values;return np.where(ok,C[m][r,k,h+24]-C[m][r,k,h],np.nan)
for (g,s),ix in o.groupby(['G','src']).indices.items():
    if (y[ix]>0).sum()<40:continue
    best=max(range(-24,25,3),key=lambda sh:np.nan_to_num(np.corrcoef(*(lambda f,q:(f[q],y[ix][q]))(np.nanmean([fc(m,sh,1)[ix] for m in M[:4]],0),np.isfinite(fc(M[0],sh,1)[ix])&np.isfinite(fc(M[2],sh,1)[ix])&np.isfinite(fc(M[1],sh,1)[ix])&np.isfinite(fc(M[3],sh,1)[ix])))[0,1]))
    for l in(1,3):
        X=np.array([fc(m,best,l)[ix] for m in M]);q=np.isfinite(X).all(0) if l<3 else np.isfinite(X).sum(0)>=7;yy=y[ix][q];X=X[:,q];b=np.nanmean(X,0);f=lambda v:f'{np.nansum(v)/yy[np.isfinite(v)].sum():.2f}/{np.nansum(abs(v-yy))/yy[np.isfinite(v)].sum():.2f}'
        ks=o.k.values[ix][q];r=pd.DataFrame(dict(k=ks,y=yy,b=b)).groupby('k').sum();r=(r.b/r.y)[r.y>20]
        big=b>=20;print(g,s,'start',best,'day',l,'n',q.sum(),'stations',len(set(ks)),max(o.date.values[ix].tolist()),'| fc/obs / error: AVG',f(b),' '.join(f'{m[:9]}:{f(x)}' for m,x in zip(M,X)),'| station fc/obs 10/50/90%',r.quantile([.1,.5,.9]).round(2).tolist(),f'| when avg>=20mm obs/fc {yy[big].sum()/max(b[big].sum(),1):.2f} n{big.sum()}')
