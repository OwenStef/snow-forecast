import numpy as np,pandas as pd,os,warnings; warnings.filterwarnings('ignore')
p=pd.read_csv('points.csv'); EL=p.elev.values; N=len(p); ix={a:i for i,a in enumerate(p.id)}
MG=['ecmwf_ifs025','ncep_gfs025','ncep_nbm_conus','ncep_hrrr_conus','dwd_icon','ukmo_global_deterministic_10km','meteofrance_arpege_world025','cma_grapes_global','cmc_gem_gdps']; WG=np.array([.8,.5,2.7,1.4,.6,1.1,.5,.8,.5])
MT=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','ncep_nbm_conus','ncep_hrrr_conus','dwd_icon','cmc_gem_gdps','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global']; WL=np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5]); WH=np.array([1,.5,.5,3.6,.5,1.7,.5,.5,.6,.5,1.])
o=pd.read_parquet('obs/d.parquet'); o['i']=o.station.map(ix); o['date']=o.day.astype(str); o['z']=p.tz.values[o.i]; o=o.groupby('z',group_keys=False)[o.columns.tolist()].apply(lambda g:g.assign(u=pd.to_datetime(g.date).dt.tz_localize(g.z.iloc[0]).dt.tz_convert('UTC').dt.tz_localize(None).astype('datetime64[s]').astype('int64'))).reset_index(drop=True)
o['gust']=np.fmax(o.max_wind_gust_kts,o.max_wind_speed_kts)*1.15078; o.loc[(o.gust>110)|(o.gust<3),'gust']=np.nan; bad=(o.max_temp_f-o.min_temp_f<.5)|(o.max_temp_f-o.min_temp_f>70)|~o.min_temp_f.between(-60,90)|~o.max_temp_f.between(-50,110); o.loc[bad,['min_temp_f','max_temp_f']]=np.nan
F=(o.date>='2026-07-01').values
def el(E): return np.where(np.isfinite(E)&(E>-900),E,EL)
def day(t,x,i,u,how): # x: station,time
    dt=int(np.median(np.diff(t))); s=np.searchsorted(t,u+ (1 if how=='g' else 0)); e=np.searchsorted(t,u+86400,side='right'); r=np.full((len(u),2),np.nan)
    for a,b in set(zip(s,e)):
        k=(s==a)&(e==b)
        if b-a<3 or t[b-1]<u[k][0]+86400-21600: continue
        z=x[i[k],a:b]; full=np.isfinite(z).mean(1)>.85; r[k,0]=np.where(full,np.nanmax(z,1),np.nan); r[k,1]=np.where(full,np.nanmin(z,1),np.nan)
    return r
def win(ms,V,how):
    W=o[~F]; R=[]
    for m in ms:
        z=np.load(f'fc/st{V}_{m}.npz'); d=(el(z['E'])-EL)[:,None]; x=z['x']*2.23694 if how=='g' else (z['x']+d*.0065)*1.8+32; R.append(day(z['t'],x,W.i.values,W.u.values,how))
    return W,np.stack(R,2) # row,max/min,model
def fall(ms,V,how,L):
    out=[];rows=[]
    for d in pd.date_range('2026-09-26','2026-12-25'):
        W=o[F&(o.date==f'{d+pd.Timedelta(days=L-1):%Y-%m-%d}')]
        if not len(W): continue
        R=[]
        for m in ms:
            q={'dwd_icon':['dwd_icon_global_native','dwd_icon'],'cmc_gem_gdps':['cmc_gem_gdps_15km']}.get(m,[m]); f=[x for x in q if os.path.exists(f'fc/{V}_{x}_{d:%Y%m%d}.npz')]
            if not f: R.append(np.full((len(W),2),np.nan)); continue
            z=np.load(f'fc/{V}_{f[0]}_{d:%Y%m%d}.npz'); dd=(el(np.load(f'fc/cell_{f[0]}.npz')['E'])-EL)[:,None]; t=int(d.timestamp())+z['h']*3600; x=z['x']*2.23694 if how=='g' else (z['x']+dd*.0065)*1.8+32; R.append(day(t.astype('int64'),x,W.i.values,W.u.values,how))
        out.append(np.stack(R,2)); rows.append(W)
    return pd.concat(rows),np.concatenate(out)
def av(X,w): f=np.isfinite(X); return (np.where(f,X,0)*w).sum(1)/(f*w).sum(1)
G={'Northeast':['vermont','new-england','new-york','bc-new-england'],'Mid-Atlantic':['mid-atlantic'],'Midwest':['midwest'],'BC':['canada-bc'],'Alberta':['canada-alberta'],'E Canada':['canada-east'],'Alaska':['alaska','bc-alaska']}
def rep(l,W,X,y,w,add,k=None):
    ok=(np.isfinite(X).sum(1)>=5)&np.isfinite(y); X,y,W=X[ok],y[ok],W[ok]; b,c=av(X,np.ones(X.shape[1])),av(X,w)+add; reg=p.reg.values[W.i.values]
    for g,rs in G.items():
        z=np.isin(reg,rs)
        if z.sum()<200: continue
        yy,bb,cc=y[z],b[z],c[z]; u,ii=np.unique(W.date.values[z],return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); e,e0=abs(cc-yy),abs(bb-yy); q=100*(np.bincount(ii,e)[r].sum(1)/np.bincount(ii,e0)[r].sum(1)-1); s=f'{l:22s} {g:12s} n{z.sum():5d} {e0.mean():.2f}->{e.mean():.2f} {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(q,.025):+.1f} {np.quantile(q,.975):+.1f}) bias {(bb-yy).mean():+.1f}->{(cc-yy).mean():+.1f}'
        if k:
            def et(v): h=((v>=k)&(yy>=k)).sum(); f=((v>=k)&(yy<k)).sum(); m=((v<k)&(yy>=k)).sum(); rr=(h+f)*(h+m)/len(yy); return f'{(h-rr)/(h+f+m-rr):.3f} ({h}/{f})'
            s+=f' | {k}: {et(bb)}->{et(cc)}'
        print(s,flush=True)
if __name__=='__main__':
    W,R=win(MG,'wind','g'); rep('gust winter 25-26',W,R[:,0],W.gust.values,WG,0,35)
    for L in(1,3): W,R=fall(MG,'wind','g',L); rep(f'gust fall day {L}',W,R[:,0],W.gust.values,WG,0,35)
    W,R=win(MT,'temp','t'); rep('low winter 25-26',W,R[:,1],W.min_temp_f.values,WL,0); rep('high+1.6 winter 25-26',W,R[:,0],W.max_temp_f.values,WH,1.6)
    Z={L:fall(MT,'temp','t',L) for L in(1,3,5)}
    for L,(W,R) in Z.items(): rep(f'low fall day {L}',W,R[:,1],W.min_temp_f.values,WL,0)
    for L,(W,R) in Z.items(): rep(f'high+1.6 fall day {L}',W,R[:,0],W.max_temp_f.values,WH,1.6)
