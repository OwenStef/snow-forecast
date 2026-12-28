import pandas as pd,numpy as np,warnings; warnings.filterwarnings('ignore'); pd.set_option('display.width',250)
from sklearn.metrics import roc_auc_score as auc
h=pd.concat([pd.read_pickle(f'hz/sugarloaf_{y}.pkl') for y in(2020,2021)]); h.index.name='loc'; m=pd.read_pickle('sl/mwn.pkl'); m['t']=pd.to_datetime(m.valid,utc=True).dt.round('h'); m=m.drop_duplicates('t').set_index('t'); u=h.index.tz_convert('UTC'); h['mw']=m.sknt.reindex(u).values*1.15078; h['mwd']=m.drct.reindex(u).values; h['mwg']=m.gust.reindex(u).values*1.15078
print(h[['gust','s10','s80','s925','s850','s700']].corrwith(h.mw).round(2).to_dict()); d=(h.d850-h.mwd+180)%360-180; print('850 dir minus Mt Washington',d[h.mw>35].describe().round().to_dict())
h['day']=h.index.strftime('%Y-%m-%d'); h['hr']=h.index.hour; w=h[(h.hr>=8)&(h.hr<=12)]
def vec(g,s,d): r=np.radians(g[d]); W=g[s]; return (np.degrees(np.arctan2((W*np.sin(r)).sum(),(W*np.cos(r)).sum()))%360)
D=pd.DataFrame({'gust':w.groupby('day').gust.max(),'gmean':w.groupby('day').gust.mean(),'s850':w.groupby('day').s850.mean(),'s80':w.groupby('day').s80.mean(),'s10':w.groupby('day').s10.mean(),'s925':w.groupby('day').s925.mean(),'s700':w.groupby('day').s700.mean(),'mw':w.groupby('day').mw.mean(),'mwg':w.groupby('day').mwg.max(),'d850':w.groupby('day').apply(lambda g:vec(g,'s850','d850')),'d80':w.groupby('day').apply(lambda g:vec(g,'s80','d80')),'mwd':w.groupby('day').apply(lambda g:vec(g.dropna(subset=['mw','mwd']),'mw','mwd')),'t2':w.groupby('day').t2.mean()})
p=pd.read_pickle('sl/noon.pkl'); p.columns=[c.replace(' SuperQuad','').replace('#3 T-Bar/Bateau','T-Bar') for c in p.columns]
ADD={'SuperQuad':'2021-12-03 2021-12-21 2022-01-15 2022-03-08','Skyline':'2021-12-21 2021-12-23 2022-01-15 2022-01-17 2022-02-02 2022-03-08 2022-03-10 2022-03-12 2022-03-13 2022-03-21 2022-03-22 2022-04-02 2022-04-20 2022-04-26 2022-04-28 2022-01-30','Timberline':'2021-12-03 2021-12-21 2021-12-28 2022-01-15 2022-01-17 2022-02-02 2022-02-19 2022-03-14 2022-03-15 2022-03-21','King Pine':'2022-01-15 2022-01-17 2022-01-18 2022-02-17 2022-03-08 2022-03-21 2022-03-22 2022-03-29','West Mountain':'2022-01-17','Whiffletree':'2022-01-05 2022-02-17 2022-03-08','Double Runner East':'2022-04-02 2021-12-17','Skidway':'2021-12-17','Sawduster':'2021-12-17'}
DROP={'2022-04-08':['SuperQuad','Skyline','Whiffletree','King Pine'],'2022-02-19':['Whiffletree','King Pine'],'2022-04-28':['SuperQuad'],'2021-12-17':['SuperQuad','Skyline']}
for l,ds in ADD.items():
    for q in ds.split():
        if q in p.index: p.loc[q,l]='on_hold'
        else: p.loc[q]=None; p.loc[q,l]='on_hold'
for q,ls in DROP.items(): p.loc[q,ls]=None
A=p.reset_index(names='day').melt('day',var_name='lift',value_name='st').dropna(); A=A.merge(D.reset_index(),on='day'); A['y']=np.where(A.st=='on_hold',1,np.where(A.st=='open',0,np.nan))
# a lift that ran in the week before and after but shows closed all day
o=A[A.st=='open'].groupby('lift').day.apply(lambda s:pd.to_datetime(s).values); A['dt']=pd.to_datetime(A.day)
def ins(r): v=o[r.lift]; z=(v-np.datetime64(r['dt']))/np.timedelta64(1,'D'); return ((z<0)&(z>=-7)).any() and ((z>0)&(z<=7)).any()
A['shut']=(A.st=='closed')&A.apply(ins,axis=1); A.to_pickle('sl/A.pkl'); D.to_pickle('sl/D.pkl'); A.dropna(subset=['y']).drop(columns='dt').to_csv('sl/sugarloaf_liftdays.csv',index=False)
if __name__=='__main__':
    print('AUC held vs running, by wind measure'); K=['gust','gmean','s10','s80','s925','s850','s700','mw','mwg']; R=[]
    for l in A.lift.unique():
        q=A[(A.lift==l)&A.y.notna()]
        if q.y.sum()<8: continue
        R.append([l,int(q.y.sum()),len(q),int(A[(A.lift==l)].shut.sum())]+[round(auc(q.y[q[k].notna()],q[k].dropna()),2) for k in K])
    print(pd.DataFrame(R,columns=['lift','held','ran+held','shut']+K).to_string())
    B=['N','NE','E','SE','S','SW','W','NW']
    for l in('Timberline','Skyline','SuperQuad','King Pine','Whiffletree','West Mountain','Double Runner East'):
        q=A[(A.lift==l)&(A.y.notna()|A.shut)]; q=q.assign(sec=[B[int(((x+22.5)%360)//45)] for x in q.d850],sp=pd.cut(q.s850,[0,20,30,40,50,120],labels=['<20','20-30','30-40','40-50','50+'])); t=q.groupby(['sec','sp']).apply(lambda g:f'{int((g.y==1).sum())}/{int(g.y.notna().sum())}'+(f'+{int(g.shut.sum())}' if g.shut.sum() else '')).unstack().reindex(B); print('\n',l,'held/(held+ran)+shut, by 5,000 ft wind'); print(t.fillna('').to_string())
