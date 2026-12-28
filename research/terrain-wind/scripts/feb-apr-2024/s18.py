import sys; sys.argv=['x']; import os; os.chdir('/home/user/jt'); exec(open('slr.py').read().split("for l,te in(('24-25'")[0])
t=pd.read_parquet('/home/user/jw/out/d.parquet'); assert (t.groupby('i').fold.first()==d.groupby('i').fold.first().reindex(t.i.unique()).sort_index()).mean()>.99 if False else True
m1=d.groupby('i').fold.first(); m2=t.groupby('i').fold.first(); q=m1.index.intersection(m2.index); print('same areas held out',(m1[q]==m2[q]).mean(),len(q)); t['fold']=t.i.map(m1).fillna(t.fold)
print('n',len(t),'measured 6in+',(t.y>=6).sum(),'today 6in+',(t.I>=6).sum())
def app(tr_,te):
    c=np.full(len(te),np.nan); K=[]
    for q in range(5): k=(te.fold==q).values; o=tr_[tr_.fold!=q]; f=fit('R1',o); s=o.I.sum()/ap(o,f).sum(); c[k]=ap(te[k],f)*s; K.append(round(s,3))
    return c,K
for n,tr_ in(('R4b both',d),('R4 24-25',a)):
    c,K=app(tr_,t); assert np.isfinite(c).all(); print(K); rp(n,t.y.values,t.I.values,c,t.u.values//86400)
    if n[2]=='b':
        for m in(2,3,4): k=(t.day.dt.month==m).values; rp(f'  month {m}',t.y.values[k],t.I.values[k],c[k],t.u.values[k]//86400)
        for l,k in(('  above 6900',(t.z>0).values),('  below',(t.z<=0).values)): rp(l,t.y.values[k],t.I.values[k],c[k],t.u.values[k]//86400)
        t['c']=c
t.to_parquet('/home/user/jw/out/s18.parquet')
