# TUNING DATA ONLY (winter 2024-25, autumn before Nov 22): how the site's inches compare, by how much water fell and at what temperature
from lib import *
import warnings; warnings.filterwarnings('ignore')
B=pd.read_parquet('out/oB.parquet'); RB=np.load('out/RB.npy',mmap_mode='r'); k=np.where((B.start<'2025-05-01')&B.known&B.snow.notna()&B.water.notna()&(B.net=='US'))[0]; R=np.asarray(RB[k]); o=B.iloc[k].copy(); o['g']=p.g.values[o.i]; west=(o.g=='west-valley').values
w=np.where(west[:,None],W1,EQ); f=np.isfinite(R); s=(f*w[:,:,None]).sum(1); M=(np.where(f,R,0)*w[:,:,None]).sum(1)/s; o['w']=M[:,0]; o['sw']=M[:,1]; o['in']=M[:,2]; o['share']=o.sw/np.maximum(o.w,.01); o['r']=o['in']/np.maximum(o.sw/25.4,1e-4); o['wo']=o.water/25.4; o['ro']=o.snow/o.wo.clip(lower=.005); o.to_parquet('out/ratio_tune.parquet')
for nm,g in (('West',west),('other US',~west)):
    q=o[g&(o.share>.97)&(o.wo>=.1)&(o.snow>=.5)&(o.ro<60)]; b=pd.cut(q.wo,[.099,.2,.35,.6,1,1.5,5]); print(nm); print(q.groupby(b).apply(lambda x:pd.Series(dict(n=len(x),days=x.start.dt.floor('D').nunique(),obs_ratio=(x.snow.sum()/x.wo.sum()),rule_ratio=(x.r*x.wo).sum()/x.wo.sum(),fc_water_bias=x.sw.sum()/25.4/x.wo.sum(),fc_inches_bias=x['in'].sum()/x.snow.sum()))).round(2).to_string())
    a=o[g&(o['in']>.3)]; b=pd.cut(a['in'],[.3,1,3,6,10,60]); print('by FORECAST inches'); print(a.groupby(b).apply(lambda x:pd.Series(dict(n=len(x),fc=x['in'].mean(),obs=x.snow.mean(),bias=x['in'].sum()/x.snow.sum(),water_bias=x.sw.sum()/x.water.sum(),ratio_fc=x['in'].sum()/(x.sw.sum()/25.4)))).round(2).to_string())
