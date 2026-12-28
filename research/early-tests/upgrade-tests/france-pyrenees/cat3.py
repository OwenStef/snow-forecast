from sc3 import *;import json
h=pd.DataFrame(json.load(open('dl/cat30.json')));h=h[h.codi_estat!='T'];h['t']=pd.to_datetime(h.data_lectura);w=h.assign(v=h.valor_lectura.astype(float)).pivot_table(index='t',columns='codi_estacio',values='v').resample('30min').mean().rolling(13,center=True,min_periods=6).median()
p=pd.DataFrame(json.load(open('dl/catp.json')));p['d']=pd.to_datetime(p.data_lectura);p['p']=p.valor.astype(float);p['id']='C'+p.codi_estacio
o=O[O.part=='cat'].merge(p[['id','d','p']],on=['id','d'],how='left').reset_index(drop=True)
def rise(e,d):  # largest climb inside the day after 6 h smoothing
    x=w[e[1:]].reindex(pd.date_range(d,d+pd.Timedelta(hours=24),freq='30min')).dropna().values
    return max((x-np.minimum.accumulate(x)).max(),0) if len(x)>40 else np.nan
o['rise']=[rise(e,d) for e,d in zip(o.id,o.d)]
W0=C.copy();F=np.array([fc(m,o,0,1) for m in M]);o['f']=nm(F,np.ones(9))
# raw precipitation forecast, same window
R=[]
for m in M:
    a=np.full((len(days),len(P),NH+1),np.nan)
    for d,dd in enumerate(days):
        ds=str(dd)[:10];mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m;fn=f'fc/{mm}_{ds}_precipitation.npz'
        if not os.path.exists(fn):continue
        z=np.load(fn);t,v=z['t'],z['v'];r0=int(dd.timestamp());st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]];H=r0+np.arange(NH)*3600;i=np.searchsorted(t,H+3600);j=np.minimum(i,len(t)-1);a[d]=np.c_[np.zeros(len(P)),np.cumsum(v[:,j]*np.where((i<len(t))&(st[j]<=H),3600/(t[j]-st[j]),np.nan),1)]
    C[m]=a;R.append(fc(m,o,0,1))
o['pf']=nm(np.array(R),np.ones(9))
g=o.groupby('id').agg(k=('v','size'),elev=('k',lambda x:LE[x.iloc[0]]),fc=('f','sum'),depth24=('v','sum'),rise=('rise','sum'),pf=('pf','sum'),gauge=('p','sum'),gn=('p','count')).round(0);g['name']=[P.name[ix[i]] for i in g.index];print(g.to_string());q=o.dropna(subset=['rise','f']);print('fc/net change',round(q.f.sum()/q.v.sum(),2),'fc/largest rise',round(q.f.sum()/q.rise.sum(),2),'after 1.5 cm floor',round(q.f.sum()/q.rise[q.rise>=1.5].sum(),2),'miss vs rise',round(abs(q.f-q.rise).sum()/q.rise.sum(),2));u=o.dropna(subset=['p']);u=u[u.gn.gt(0)] if 'gn' in u else u;print('water fc/gauge',round(u.pf.sum()/u.p.sum(),2))
for s,e in(('2026-11-01','2026-11-30'),('2026-12-01','2026-12-26')):
    k=q[(q.d>=s)&(q.d<=e)];print(s,'fc/net',round(k.f.sum()/k.v.sum(),2),'fc/rise',round(k.f.sum()/k.rise.sum(),2))
q=q.copy();q['wk']=q.di//7
for tgt in('v','rise'):
    y=q[tgt].values;f=q.f.values;wk=q.wk.values;z=np.zeros(len(y));cc=np.linspace(.3,1.5,61)
    for x in np.unique(wk):
        tr=abs(wk-x)>0;z[wk==x]=f[wk==x]*cc[np.argmin([abs(f[tr]*a-y[tr]).sum() for a in cc])]
    big=y>=15;print(tgt,'scaled held-out miss',round(abs(z-y).sum()/abs(f-y).sum()-1,3),'days>=15cm',big.sum(),round(abs(z-y)[big].sum()/abs(f-y)[big].sum()-1,2))
x=O[(O.part!='cat')].copy();fr=pd.read_pickle('fr.pkl');fr['id']='F'+fr.geo_id_wigos;x=x.merge(fr[['id','d','dh','gap']],on=['id','d']);x=x[x.gap==1].dropna();print('France: observers new snow / net depth change (never below 0), same days',round(x.v.sum()/(x.dh.clip(lower=0)*100).sum(),2))
