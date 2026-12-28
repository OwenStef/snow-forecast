# measured daytime max gust per station-day -> obs_{tag}.csv
import pandas as pd,numpy as np,glob,sys
P=pd.read_csv('points.csv').set_index('id')
def load(folder):
    L=[]
    for f in glob.glob(folder+'/*.csv'):
        n=f.split('/')[-1][:-4]; d=pd.read_csv(f,low_memory=False); d=d[d.station.isin(P.index)]; 
        if not len(d): continue
        t=pd.to_datetime(d[d.columns[1]])
        if n.endswith('DCP'): g=d[[c for c in d if c[:2] in('UP','UG')]].max(axis=1); s=0          # mph, highest of the hour before
        elif n.endswith('RWIS'): g=d.gust*1.15078; s=1
        else: g=d[['gust','sknt']].max(axis=1)*1.15078; s=1
        L.append(pd.DataFrame({'id':d.station,'t':t,'g':g,'inst':s}).dropna())
    try:
        d=pd.read_csv(folder+'/SNOTEL.csv.x'); L.append(pd.DataFrame({'id':d.station,'t':pd.to_datetime(d.pst)+pd.Timedelta('8h'),'g':d.gust,'inst':0}))
    except FileNotFoundError: pass
    return pd.concat(L)
def daily(o):
    o=o[(o.g>=0)].copy(); o['tz']=o.id.map(P.tz); out=[]; drop={'over120':int((o.g>120).sum())}; o=o[o.g<=120]
    # hour bucket: hourly maxima cover the hour that ends at the stamp; spot readings belong to the hour they fall in
    o['h']=np.where(o.inst==1,o.t.dt.floor('h'),(o.t-pd.Timedelta('1min')).dt.floor('h')); o['h']=pd.to_datetime(o.h)
    h=o.groupby(['id','h']).g.max().reset_index(); spikes=0
    for i,x in h.groupby('id'):
        s=x.set_index('h').g.asfreq('h'); a,b=s.shift(1),s.shift(-1); bad=(s>45)&(s>2.2*a.fillna(0))&(s>2.2*b.fillna(0))&(a.notna()|b.notna()); spikes+=int(bad.sum()); s=s[~bad]
        l=s.index.tz_localize('UTC').tz_convert(P.tz[i]); q=pd.DataFrame({'g':s.values,'d':l.strftime('%Y-%m-%d'),'hr':l.hour}); q=q[(q.hr>=6)&(q.hr<18)&q.g.notna()]
        for d,z in q.groupby('d'):
            if len(z)>=10: out.append((i,d,z.g.max(),len(z),(z.g==0).sum()))
    r=pd.DataFrame(out,columns='id day obs n zero'.split()); k=(r.obs<3)|(r.zero>=3); drop.update(spikes=spikes,days=len(r),frozen_or_calm=int(k.sum())); print(drop); return r[~k]
for tag,folder in(('fall','obs'),('winter','obs25')): 
    r=daily(load(folder)); r['exposed']=r.id.map(P.exposed); r['region']=r.id.map(P.region); r.to_csv(f'obs_{tag}.csv',index=False); print(tag,len(r),r.groupby('exposed').agg({'id':'nunique','obs':['size','median','max']}).to_string()); e=r[r.exposed==True]; print(e.groupby('id').obs.agg(['size','median','max',lambda s:(s>=40).sum()]).to_string())
