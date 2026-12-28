import pandas as pd,numpy as np,warnings; warnings.filterwarnings('ignore'); pd.set_option('display.width',250)
def daily(h,lev):
    h=h.copy(); h.index.name='loc'; h['day']=h.index.strftime('%Y-%m-%d'); w=h[(h.index.hour>=8)&(h.index.hour<=12)]; r=np.radians(w['d'+lev]); w=w.assign(u=w['s'+lev]*np.sin(r),v=w['s'+lev]*np.cos(r)); g=w.groupby('day'); D=g[[c for c in('gust','s10','s80','s925','s850','s700','t2') if c in w]].mean().rename(columns={'gust':'gmean'}); D['gust']=g.gust.max(); D['dir']=np.degrees(np.arctan2(g.u.mean(),g.v.mean()))%360; return D.dropna(subset=['s'+lev])
if __name__=='__main__':
    L=pd.read_pickle('sr/sr_lifts.pkl'); L['et']=pd.to_datetime(L.t,utc=True).dt.tz_convert('America/New_York'); L['day']=L.et.dt.date.astype(str); L['h']=L.et.dt.hour+L.et.dt.minute/60; L['st']=L.global_status.fillna(L.opening)
    N={'Barker Mountain Express #1':'Barker','Barker 6 #1':'Barker','Jordan Bowl Express #14':'Jordan Express','Jordan 8 Lift #14':'Jordan Express'}
    L['lift']=[N.get(x,x.split(' #')[0]) for x in L.name]; L=L[(L.h>=7)&(L.h<=17)&L.et.dt.month.isin([11,12,1,2,3,4])]
    # drop mechanical
    bad=(L.statusDetail=='maintenance'); 
    for l,a,b in(('Aurora Peak Quad','2024-02-22','2024-02-28'),('Jordan Express','2021-01-21','2021-01-21'),('Barker','2021-02-18','2021-02-18'),('Barker','2021-04-06','2021-04-06'),('Barker','2021-04-20','2021-04-20'),('Spruce Peak Triple','2023-01-21','2023-01-21')): bad|=(L.lift==l)&(L.day>=a)&(L.day<=b)
    bd=set(zip(L[bad].lift,L[bad].day)); g=L.assign(H=L.st=='on_hold',O=(L.st=='open')|((L.st=='scheduled')&(L.h<11))).groupby(['lift','day'])[['H','O']].any().reset_index(); g=g[[k not in bd for k in zip(g.lift,g.day)]]; g=g[g.H|g.O]; g['y']=g.H.astype(int)
    D=daily(pd.concat([pd.read_pickle(f'hz/sundayriver_{y}.pkl') for y in range(2020,2024)]),'850'); A=g.merge(D.reset_index(),on='day'); A['sp']=A.s850; A['wk']=pd.to_datetime(A.day).dt.strftime('%G%V'); A['win']=[int(x[:4])-(int(x[5:7])<8) for x in A.day]; A.to_pickle('sr/A.pkl')
    A.drop(columns=['H','O']).to_csv('sr/sundayriver_liftdays.csv',index=False); print(A.day.nunique(),'days',A.groupby('win').y.sum().to_dict())
    f=lambda g:f'{int(g.y.sum())}/{len(g)}'; k=A.groupby('lift').y.sum(); K=k[k>=8].sort_values(ascending=False).index; q=A[A.lift.isin(K)]
    print(q.groupby(['lift',pd.cut(q.sp,[0,20,30,40,50,120])]).apply(f).unstack().to_string())
    q=q[q.sp>=25]; print('25+ mph by direction'); print(q.groupby(['lift',pd.cut(q.dir,[-1,60,150,210,255,285,315,361],labels=['N-NE','E-SE','S','SW','W','WNW-NW','NNW'])]).apply(f).unstack().to_string())
