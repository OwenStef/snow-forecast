from tune import *
pd.set_option('display.max_columns',40)
import warnings; warnings.filterwarnings('ignore')
A=pd.read_parquet('out/oA.parquet'); RA=np.load('out/RA.npy',mmap_mode='r'); B=pd.read_parquet('out/oB.parquet'); RB=np.load('out/RB.npy',mmap_mode='r'); T=json.load(open('out/tune.json')); pd.set_option('display.width',250)
W=np.array(T['canada-bc']['1']['w']['fitted'][0]); q=np.where(p.g.values[B.i]=='canada-bc')[0]; R=np.asarray(RB[q]); o=B.iloc[q].copy(); o['e0']=mix(R[:,:,0],EQ); o['fit']=mix(R[:,:,0],W); o['west']=mix(R[:,:,0],W1); o['nbm']=R[:,3,0]; o['elev']=p.elev.values[o.i]; o['net']=p.id.str[:2].values[o.i]; o['sn_eq']=mix(R[:,:,2],EQ); o['sn_fit']=mix(R[:,:,2],W)
o['band']=pd.cut(o.elev,[-1,100,400,800,1200,3000]); o=o[o.water.notna()&o.e0.notna()]
def s(x):
    y=x.water; z=x[x.snow.notna()]; m=lambda f:round((abs(f-y).mean()/abs(x.e0-y).mean()-1)*100,1); return pd.Series(dict(st=x.i.nunique(),n=len(x),obs=round(y.mean(),2),bias_eq=round((x.e0.sum()/y.sum()-1)*100),bias_fit=round((x.fit.sum()/y.sum()-1)*100),nbm_cov=round(x.nbm.notna().mean(),2),fit=m(x.fit),west=m(x.west),fit85=m(.85*x.fit),eq85=m(.85*x.e0),sn_eq=round((z.sn_eq.sum()/max(z.snow.sum(),.1)-1)*100) if len(z) else None))
print(o.groupby(['band']).apply(s)); w=o.start>='2025-10-01'; print(o.groupby(w).apply(s))
o['j']=o.i; t=o.groupby('j').apply(s); t['name']=pd.read_parquet('obs/ghcn_st.parquet').set_index('id').name.reindex(p.id.values[t.index]).values; t['elev']=p.elev.values[t.index]; t['place']=p.place.values[t.index]; t['zero']=o.groupby('i').apply(lambda x:((x.water==0)&(x.e0>5)).sum()/max(1,(x.e0>5).sum())); print(t.sort_values('bias_eq')[['name','elev','place','n','obs','bias_eq','bias_fit','fit','fit85','zero']].iloc[::4].to_string()); print('stations with fit better',(t.fit<0).mean(),'fit85 better than fit',(t.fit85<t.fit).mean())
g=t.index[(t.bias_eq.between(-40,60))&(t.zero<.15)]; print(len(g),'sound stations'); print(o[o.i.isin(g)].groupby('band').apply(s)); print(s(o[o.i.isin(g)]).to_dict())
