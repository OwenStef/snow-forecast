import numpy as np,pandas as pd,sys
pd.set_option('display.width',200)
S=pd.read_pickle('S.pkl');o=pd.read_pickle('obs.pkl'); reg=S.region.values[o.k.values]
N=dict(ecmwf_ifs025='ECMWF',ecmwf_aifs025_single='ECMWF AI',ncep_gfs013='GFS',ncep_nbm_conus='NBM',ncep_hrrr_conus='HRRR',dwd_icon='ICON',cmc_gem_gdps_15km='GEM',ukmo_global_deterministic_10km='UK Met',meteofrance_arpege_world025='ARPEGE',jma_gsm='JMA',cma_grapes_global='CMA',nws='NWS')
M=list(N)
WEST=['tahoe','california','northwest','idaho','utah','colorado','rockies','southwest']
def load(v): return {m:np.load(f'lead_{m}.npz')[v] for m in M}
day=((o.t0.values)//86400).astype(int)
def stats(f,y): return dict(err=np.abs(f-y).sum()/y.sum(),bias=f.sum()/y.sum(),r=np.corrcoef(f,y)[0,1])
def avail(D,L,sel): return [m for m in M if np.isfinite(D[m][sel,L]).mean()>.6]
def sample(D,y,sel,L,ms):
    ok=sel&np.isfinite(y)
    for m in ms: ok=ok&np.isfinite(D[m][:,L])
    return np.where(ok)[0]
def table(v,ycol,sel,leads=range(7),what='err',excl=()):
    D=load(v); y=o[ycol].values; T={}
    for L in leads:
        ms=[m for m in avail(D,L,sel&np.isfinite(y)) if m not in excl]; i=sample(D,y,sel,L,ms); r={N[m]:stats(D[m][i,L],y[i])[what] for m in ms}
        app=[m for m in ms if m!='nws']
        if not app: continue
        r['AVERAGE']=stats(np.mean([D[m][i,L] for m in app],0),y[i])[what]; r['n']=len(i); T[L+1]=r
    return pd.DataFrame(T).round(2)
if __name__=='__main__':
    w=np.isin(reg,WEST); sn=S.src.values[o.k.values]=='awdb'
    for nm,v,c,sel in [('PRECIP West SNOTEL','PR','PRCP',w&sn),('SNOW WATER West SNOTEL','SW','WTEQ',w&sn),('SNOW INCHES West gauges','IN','SNOW',w&~sn)]:
        for q in ['err','bias','r']: print('\n',nm,q);print(table(v,c,sel,what=q).to_string())
