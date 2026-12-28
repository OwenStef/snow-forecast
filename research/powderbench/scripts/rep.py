import pandas as pd,numpy as np,json,subprocess
D=pd.read_pickle('D.pkl'); teams=[c for c in D.columns if c not in('station_id','horizon_h','truth_in','valid','truth_swe_in','day')]
R='/home/user/ref/andrewnakas__powderbench'; feat=set(json.loads(subprocess.run(['git','-C',R,'show','HEAD:data/rounds/stations/2026-12-20/round.json'],capture_output=True).stdout)['featured'])
core=[t for t in teams if D.groupby('day')[t].apply(lambda s:s.notna().any()).sum()>=33]; print('coverage',{t:round(float(D[t].notna().mean()),2) for t in core})
C=D.dropna(subset=[t for t in core if D[t].notna().mean()>.8]); core=[t for t in core if D[t].notna().mean()>.8]
def tab(X):
    y=X.truth_in; cl=(X['baseline-climatology']-y).abs().mean(); o=[]
    for t in core:
        e=X[t]-y; r=dict(team=t,mae=e.abs().mean(),skill=100*(1-e.abs().mean()/cl),bias=e.mean(),rmse=(e**2).mean()**.5)
        for h in(24,48,72): r[f'mae{h}']=e.abs()[X.horizon_h==h].mean()
        g=X.horizon_h==24; a=(X[t]>=6)&g; b=(y>=6)&g; r['csi6']=(a&b).sum()/max((a|b).sum(),1); q=g&((y>=6)|(X[t]>=6)); r['hit6']=(a&b).sum()/b.sum(); r['false6']=(a&~b).sum()/max(a.sum(),1); r['mae_bigday']=e.abs()[b].mean(); r['wet3']=X[t][y>0].sum()/y[y>0].sum(); o.append(r)
    return pd.DataFrame(o).sort_values('mae').round(3)
pd.set_option('display.width',250); pd.set_option('display.max_columns',30)
for n,X in(('all western',C),('featured',C[C.station_id.isin(feat)])): print(n,len(X),X.day.nunique(),X.station_id.nunique()); print(tab(X).to_string(index=False))
u=C.day.unique(); rng=np.random.default_rng(0)
for X,l in((C,'all'),(C[C.horizon_h==24],'24h')):
  for t in core:
    if t=='STORM SENSE': continue
    d=(X['STORM SENSE']-X.truth_in).abs()-(X[t]-X.truth_in).abs(); g=d.groupby(X.day).agg(['sum','size']); 
    blk=np.arange(len(g))//3; G=g.groupby(blk).sum().values; r=rng.integers(0,len(G),(4000,len(G))); b=G[r].sum(1); m=b[:,0]/b[:,1]; print(l,t,round(d.mean(),3),'90%',np.quantile(m,[.05,.95]).round(3),'days better',int((g['sum']<0).sum()),'of',len(g))
