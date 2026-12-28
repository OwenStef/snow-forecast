import pandas as pd,numpy as np,re,difflib,glob,warnings; warnings.filterwarnings('ignore'); from sr1 import daily
norm=lambda s:re.sub(r'[^a-z0-9]','',re.sub(r"\b(express|exp|chair|lift|the|superchair|quad|triple|double|hsq|superquad|six|gondola|tram|aerial|sugarloaf|mountain|pack|high|speed|bubble)\b|#\d+",'',s.lower().replace("’","'")))
G=pd.read_pickle('geo.pkl'); G['nk']=G.name.map(norm); G=G.sort_values('length',ascending=False).drop_duplicates(['resort','nk'])
MAN={('palisades','Funitel'):'goldcoastfunitel',('palisades','Tram'):'',('palisades','Summit'):'summit',('palisades','KT-22'):'kt22',('sundayriver','Jordan Express'):'jordan8',('sugarloaf','SuperQuad'):'',('sundayriver','Barker'):'barker6'}
def match(res,l):
    g=G[G.resort==res]; k=MAN.get((res,l),norm(l)); c=g[g.nk==k]
    if len(c) and k: return c.index[0]
    if (res,l)==('palisades','Tram'): return g[g.name=='Aerial Tram'].index[0]
    if (res,l)==('sugarloaf','SuperQuad'): return g[g.name=='Sugarloaf SuperQuad'].index[0]
    m=difflib.get_close_matches(k,list(g.nk),1,.8); 
    if m: return g[g.nk==m[0]].index[0]
    p=g[g.name.str.lower().str.contains(re.escape(l.lower()))]; return p.index[0] if len(p) else None
def build():
    L=pd.read_parquet('lab.parquet'); L=L[L.insvc|L.wind|(L.h>0)]; L['day']=L.day.dt.strftime('%Y-%m-%d'); L['y']=np.where(L.resort.isin(['palisades','mammoth','deervalley','junemountain']),L.wind,L.wind|(L.h>0)).astype(int); O=[L[['resort','lift','day','y']]]
    r=pd.read_csv('/home/user/evmonaha880/tahoe-lift-rulebook/results/baseline_lift_days.csv.gz',low_memory=False); r=r[(r.in_season==1)&(r.date<'2025-10')]; O.append(pd.DataFrame(dict(resort='palisades',lift=r.lift,day=r.date,y=(r.held_wind==1).astype(int))))
    a=pd.concat(O); W=[]
    for x in a.resort.unique():
        f=[q for q in sorted(glob.glob(f'hz/{x}_*.pkl'))]
        if not f: print('no wind',x); continue
        d=daily(pd.concat([pd.read_pickle(q) for q in f]),'700').reset_index(); d['resort']=x; d['sp']=d.s700; W.append(d)
    a=a.merge(pd.concat(W),on=['resort','day'])
    for x,p in(('sugarloaf','sl'),('sundayriver','sr')):
        q=pd.read_pickle(p+'/A.pkl'); q=q[q.y.notna()].copy(); q['resort']=x
        if x=='sugarloaf': q['sp']=q.s850; q['dir']=q.d850
        a=pd.concat([a,q[[c for c in a if c in q]]])
    a['y']=a.y.astype(int); u=a[['resort','lift']].drop_duplicates(); u['gi']=[match(*k) for k in zip(u.resort,u.lift)]
    a=a.merge(u,on=['resort','lift']); g=G[['cls','det','length','az','bot','top','mx','tpi500','tpi1500']+[c for c in G if re.match(r's\d{4}$',c)]]; a=a.merge(g,left_on='gi',right_index=True,how='left')
    S=a[[c for c in g if re.match(r's\d{4}$',c)]].values; i=np.rint(a.dir.values/22.5).astype(int)%16; a['shel']=S[np.arange(len(a)),i]; a=a.drop(columns=[c for c in g if re.match(r's\d{4}$',c)])
    a['cr']=abs(np.sin(np.radians(a.dir-a.az))); a['wk']=pd.to_datetime(a.day).dt.strftime('%G%V'); a.to_pickle('W.pkl')
    print('unmatched',a[a.gi.isna()].groupby('resort').lift.unique().to_dict()); return a
if __name__=='__main__':
    a=build(); print(len(a)); print(a.groupby('resort').agg(days=('day','nunique'),lifts=('lift','nunique'),held=('y','sum'),n=('y','size'),mdir=('dir','median')).to_string())
