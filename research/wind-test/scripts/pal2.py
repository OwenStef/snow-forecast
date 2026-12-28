from pal import *
a=data(); N={'Tram':'Aerial Tram','Summit':'Summit Express','Big Blue':'Big Blue Express','Gold Coast':'Gold Coast Express','Shirley Lake':'Shirley Lake Express','Siberia':'Siberia Express','KT-22':'KT-22 Express','Headwall':'Headwall Express','Red Dog':'Red Dog Express','Treeline Cirque Express':'Treeline Cirque'}; a['lift']=a.lift.replace(N); print(a.groupby('win').agg(days=('day','nunique'),n=('y','size'),holds=('y','sum'),real=('real','mean')).round(2)); print(a.groupby('win').x.describe().round(1).to_string())
a=a[(a.win<2026)|a.real]; old=a[~a.real]; new=a[a.real&(a.win<2026)].reset_index(drop=True); dec=a[a.win==2026]
h=new.groupby('lift').y.sum(); L=sorted(h[h>=10].index); new=new[new.lift.isin(L)].reset_index(drop=True); old=old[old.lift.isin(L)&(old.win.isin([2021,2022]))]; dec=dec[dec.lift.isin(L)]
F=folds(new.wk.values,15); y=new.y.values
P={'now':np.zeros(len(y)),'older':np.zeros(len(y)),'usual':np.zeros(len(y))}
def run(f):
    t=F!=f; q=new[~t]; tr=new[t]; r=tr.groupby('lift').y.agg(lambda s:(s.sum()+.5)/(len(s)+1)); return f,pr(fit(tr,L),q),pr(fit(pd.concat([tr,old]),L),q),q.lift.map(r).values
for f,p1,p2,p3 in Parallel(4)(delayed(run)(f) for f in range(F.max()+1)): i=F==f; P['now'][i],P['older'][i],P['usual'][i]=p1,p2,p3
for n,p in P.items(): print(n,'log',round(ll(y,p).mean(),4),'brier',round(((p-y)**2).mean(),4),'sum',round(p.sum()),'of',y.sum())
print('older beats now: log',boot(ll(y,P['now'])-ll(y,P['older']),new.wk.values),'brier',boot((P['now']-y)**2-(P['older']-y)**2,new.wk.values))
m1,m2=fit(new,L),fit(pd.concat([new,old]),L); r=new.groupby('lift').y.mean(); yd=dec.y.values; br=lambda y,p:(y-p)**2
for n,p in (('now',pr(m1,dec)),('older',pr(m2,dec)),('usual',dec.lift.map(r).values)): print('Dec',n,round(ll(yd,p).mean(),4),round(((p-yd)**2).mean(),4),'sum',round(p.sum(),1),'of',yd.sum())
print('k,top',np.round(m1[:2],3),np.round(m2[:2],3)); O=[]
pd1,pd2=pr(m1,dec),pr(m2,dec); pu=dec.lift.map(r).values
for l in L:
    i=(new.lift==l).values; j=(dec.lift==l).values; g=new.wk.values[i]; o=[l,i.sum(),y[i].sum()]
    for n in('now','older'): o+=[round(P[n][i].sum(),1),boot(br(y[i],P['usual'][i])-br(y[i],P[n][i]),g)]
    o+=[j.sum(),yd[j].sum(),round(pd2[j].sum(),1),round(br(yd[j],pu[j]).mean(),4) if j.any() else None,round(br(yd[j],pd1[j]).mean(),4) if j.any() else None,round(br(yd[j],pd2[j]).mean(),4) if j.any() else None,round(m1[2][l],1),round(m2[2][l],1)]; O.append(o)
print(pd.DataFrame(O,columns='lift n held sum1 win1 sum2 win2 decN decH decSum decU dec1 dec2 mid1 mid2'.split()).to_string()); pd.to_pickle((new,old,dec,P,F,L),'pal1.pkl')
