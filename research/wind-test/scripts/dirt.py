from lift import *
R0=['palisades','mammoth','heavenly','kirkwood','deervalley','crystal','jacksonhole','bigsky']
d['sec']=pd.cut((d.dir+45)%360,[0,90,180,270,360],labels=['N','E','S','W'],include_lowest=True)
print('hold days / days by our average gust, winter + December')
b=pd.cut(d.avg,[0,20,25,30,35,40,45,100],right=False)
for r in R0+['northstar','keystone','breckenridge','parkcity','snowbird','steamboat','copper']: 
    a=d[d.resort==r]; t=a.groupby(b.loc[a.index],observed=False).y.agg(['sum','size']); print(f'{r:12s}',' '.join(f'{x}:{int(q["sum"])}/{int(q["size"])}' for x,q in t.iterrows()))
print('\nby direction of wind near 10,000 ft (N=315-45 ...), our average 20 to 35 mph')
for r in R0:
    a=d[(d.resort==r)&d.avg.between(20,35)]; print(f'{r:12s}',a.groupby('sec',observed=False).y.agg(lambda q:f'{int(q.sum())}/{len(q)}').to_dict())
# direction as one learned favourite angle: x = avg, w=cos(dir-th) and sin -> only direction, not speed-scaled; plus east flag
d['c']=np.cos(np.radians(d.dir)); d['s']=np.sin(np.radians(d.dir)); d['cw']=d.c*d.avg/10; d['sw']=d.s*d.avg/10; d['east']=((d.dir>=0)&(d.dir<=135)).astype(float)+0; d['eavg']=d.east*d.avg/10; d['lav']=d.avg
d['nc']=np.cos(np.radians(d.nwsdir)).fillna(0)*d.avg/10; d['ns']=np.sin(np.radians(d.nwsdir)).fillna(0)*d.avg/10
X={'NWS dir x speed':['avg','nc','ns'],'speed':['avg'],'speed+cos/sin':['avg','c','s'],'speed+east':['avg','east'],'speed x dir':['avg','cw','sw']}
print('\nleft-out weeks: AUC and log loss')
for r in R0:
    a=d[(d.resort==r)&~d.live]; o=[]
    for k,c in X.items():
        q=cv(a,c); z=q.notna(); p=q[z].clip(.005,.995); y=a.y[z]; o.append(f'{k}: {auc(y,q[z]):.2f}/{-(y*np.log(p)+(1-y)*np.log(1-p)).mean():.3f}')
    print(f'{r:12s}',' | '.join(o))
print('\none cutoff for all'); 
for nm,L in(('five that name wind',NAMED),('Heavenly+Kirkwood',['heavenly','kirkwood']),('Tahoe',['palisades','heavenly','kirkwood','northstar'])):
    for t in(30,35,40,45,55):
        o=[]
        for lv in(False,True):
            a=d[d.resort.isin(L)&(d.live==lv)]; h=a.avg.round()>=t; o.append(f'{int((h&(a.y==1)).sum())}/{int(a.y.sum())} false {int((h&(a.y==0)).sum())} of {int((a.y==0).sum())}')
        print(nm,t,'winter',o[0],'| Dec',o[1])
for thr in(1,5):
    for r in('palisades','mammoth'):
        a=d[(d.resort==r)]; y=(a.n>=thr); print(r,'lifts>=',thr,'days',y.sum(),'AUC avg',round(auc(y,a.avg),2),'w700',round(auc(y,a.w700),2),{t:f'{int((y&(a.avg.round()>=t)).sum())}/{y.sum()} fa {int((~y&(a.avg.round()>=t)).sum())}' for t in(30,35,40,45)})
# lift level, wind-named resorts
l=s.assign(day=s.day).merge(d[['resort','day','avg','w700','dir','east','wk','live']],on=['resort','day'])
for r in('palisades','mammoth'):
    print('\n',r)
    for k,a in l[l.resort==r].groupby('lift'):
        if a.wind.sum()>=8 and not a.wind.all(): 
            w=a[a.wind]; print(f'{k:34s} held {len(w):2d}/{len(a):3d} AUC speed {auc(a.wind,a.avg):.2f} | median forecast gust on held days {w.avg.median():.0f}, other days {a[~a.wind].avg.median():.0f} | held days with east wind {w.east.mean()*100:.0f}%, other days {a[~a.wind].east.mean()*100:.0f}% | rate at 25-40: east {a[a.avg.between(20,40)&(a.east==1)].wind.agg(lambda q:f"{q.sum()}/{len(q)}")}, west/south {a[a.avg.between(20,40)&(a.east==0)].wind.agg(lambda q:f"{q.sum()}/{len(q)}")}')
