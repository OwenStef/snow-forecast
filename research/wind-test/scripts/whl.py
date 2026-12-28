# real GFS forecasts, Jan-Mar 2021: chances from curves tuned on the four earlier winters
from whs import *; from pal import fit,pr
e=pd.read_pickle('whx.pkl'); g=pd.concat([pd.read_pickle(f) for f in sorted(glob.glob('gfsw/*.pkl'))]).drop_duplicates(['init','lead']); print('days by lead',g.groupby('lead').day.nunique().to_dict())
L=['7th Heaven','Crystal','Glacier','Harmony','Peak','Peak 2 Peak','Showcase','Symphony']; a=rec().merge(e[['day','x']],on='day'); a=a[a.lift.isin(L)].reset_index(drop=True); y=a.y.values
def cvp(G):
    p,u=np.zeros(len(y)),np.zeros(len(y))
    for f in np.unique(G): t=G!=f; p[~t]=pr(fit(a[t],L),a[~t]); u[~t]=a.lift[~t].map(a[t].groupby('lift').y.mean())
    return p,u
p,u=cvp(folds(a.wk.values)); pw,uw=cvp(a.win.values); m=fit(a,L); print('k,top',np.round(m[:2],3),'skill weeks',round(1-((p-y)**2).sum()/((u-y)**2).sum(),3),'winters',round(1-((pw-y)**2).sum()/((uw-y)**2).sum(),3))
for l in L: i=(a.lift==l).values; print(f'{l}: {y[i].sum()}/{i.sum()} said {p[i].sum():.1f} beats {boot((u[i]-y[i])**2-(p[i]-y[i])**2,a.wk.values[i]):.2f} winters skill {1-((pw[i]-y[i])**2).sum()/((uw[i]-y[i])**2).sum():.3f} mid {m[2][l]:.1f}')
c=pd.cut(p,[0,.05,.1,.2,.35,.5,.7,1]); print(pd.DataFrame(dict(p=p,y=y)).groupby(c).agg(n=('y','size'),said=('p','mean'),came=('y','mean')).round(2).to_string())
C=['gust','u850','v850','u700','v700']; Z=lambda q:np.c_[np.ones(len(q)),q[C].values,np.hypot(q.u850,q.v850),np.hypot(q.u700,q.v700)]
j=g.merge(e[['day','x']],on='day').dropna(subset=C+['x']); j0=j[j.lead==0]; b=np.linalg.lstsq(Z(j0),j0.x,rcond=None)[0]; j['fx']=Z(j)@b
tr=a[(a.win<2020)|(a.day<'2021')]; mt=fit(tr,L); us=tr.groupby('lift').y.mean(); r=[]
for ld,q in j.groupby('lead'):
    t=a[a.day>='2021'][['lift','day','y','wk']].merge(q[['day','fx']].rename(columns={'fx':'x'}),on='day'); pp=pr(mt,t); uu=t.lift.map(us).values; o=dict(lead=ld,days=t.day.nunique(),r=round(np.corrcoef(q.fx,q.x)[0,1],2),closed=t.y.sum(),said=round(pp.sum(),1),skill=round(1-((pp-t.y)**2).sum()/((uu-t.y)**2).sum(),3))
    for l in L: i=(t.lift==l).values; o[l]=round(1-((pp[i]-t.y[i])**2).sum()/((uu[i]-t.y[i])**2).sum(),2)
    r.append(o)
print(pd.DataFrame(r).to_string())
d=a.groupby('day').agg(n=('y','sum'),x=('x','first'),wk=('wk','first'),win=('win','first'),k=('y','size')).reset_index(); d=d[d.k>=6]; d['y']=(d.n>=2).astype(int); d['lift']='any'; F=folds(d.wk.values); q=np.zeros(len(d)); v=np.zeros(len(d))
for f in np.unique(F): t=F!=f; q[~t]=pr(fit(d[t],['any']),d[~t]); v[~t]=d.y[t].mean()
print('any 2+:',d.y.sum(),'/',len(d),'said',round(q.sum(),1),'beats',boot((v-d.y.values)**2-(q-d.y.values)**2,d.wk.values),'skill',round(1-((q-d.y)**2).sum()/((v-d.y)**2).sum(),3),fit(d,['any']))
