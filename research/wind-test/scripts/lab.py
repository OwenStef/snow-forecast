import pandas as pd,numpy as np
d=pd.read_parquet('/tmp/w/lifts.parquet'); d['s']=d.status.str.lower().str.strip()
WIND={'wind hold','wind closure','windy conditions','weather hold'}; HOLD={'onhold','hold','on_hold'}
d=d[(d.hh>=8)&(d.hh<15.5)]
OPEN={'open','30 minutes or less','no foot passengers','foot passengers only','experts only','download only','open to mid-station only','mid-station only','mid-station: advanced terrain only','no offload at kt-22','return to alpine base now','return to palisades base now'}
g=d.assign(o=d.s.isin(OPEN)*d.n,w=d.s.isin(WIND)*d.n,h=d.s.isin(HOLD)*d.n,a=(d.s=='anticipated weather impact')*d.n,season=(d.s=='closed for season')*d.n,mech=d.s.str.contains('mechanical')*d.n).groupby(['resort','lift','type','day'],dropna=False)[['n','o','w','h','a','season','mech']].sum().reset_index()
ty=g.dropna(subset=['type']).drop_duplicates(['resort','lift']).set_index(['resort','lift']).type; g['type']=[t if isinstance(t,str) else ty.get((r,l)) for r,l,t in zip(g.resort,g.lift,g.type)]
SURF=(g.type.fillna('')+' '+g.lift).str.contains('Magic|Carpet|Rope|Tow\b|Surface|Platter|T-Bar|conveyor',case=False); g=g[~SURF]
g['day']=pd.to_datetime(g.day); g['open']=g.o>0; g['wind']=(g.w>0)
# in service: ran at some point in the 7 days before and the 7 days after (or within data edge) -> all-day closed is then unusual
g=g.sort_values(['resort','lift','day']); out=[]
for k,x in g.groupby(['resort','lift']):
    x=x.set_index('day'); o=x.index[x.open]
    x['insvc']=[((o>=t-pd.Timedelta('8D'))&(o<t)).any() and ((o<=t+pd.Timedelta('8D'))&(o>t)).any() or x.open[t] for t in x.index]; out.append(x.reset_index())
g=pd.concat(out,ignore_index=True); g=g[g.n>=3]; g['shut']=g.insvc&~g.open
g.to_parquet('/tmp/w/lab.parquet')
s=g[g.insvc|g.wind|(g.h>0)]; r=s.groupby('resort').agg(days=('day','nunique'),lifts=('lift','nunique'),liftdays=('n','size'),wind=('wind','sum'),winddays=('day',lambda q:q[s.loc[q.index,'wind']].nunique()),hold=('h',lambda q:(q>0).sum()),holddays=('day',lambda q:q[s.loc[q.index,'h']>0].nunique()),shut=('shut','sum'),antic=('a',lambda q:(q>0).sum())); print(r.to_string())
print(d[d.resort=='palisades'].groupby('type').lift.unique().to_dict())
w=s[s.wind]; print(w.groupby(['resort',w.day.dt.strftime('%Y-%m')]).size().unstack(fill_value=0).to_string())
h=s[s.h>0]; print(h.groupby(['resort',h.day.dt.strftime('%Y-%m')]).size().unstack(fill_value=0).to_string())
for q in('palisades','mammoth'): print(q,w[w.resort==q].groupby('lift').day.nunique().sort_values(ascending=False).to_dict())
print(w[w.resort=='palisades'].groupby('day').size().to_string())
