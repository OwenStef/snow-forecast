from joint import *
a,b=d[d.win==0],d[d.win==1]
def sc(FEs,ho=True):
    import joint; joint.FE=FEs; c=np.zeros(len(b))
    for q in range(5): te=(b.fold==q).values; m=fit('J5',a[a.fold!=q]); c[te]=np.maximum(b.I.values[te]+m.predict(b[te][FEs]),0)
    return c
for nm,F in(('all',FE),('no place or month',['S','W','I','r0','z','f']),('no place',['S','W','I','r0','z','f','m']),('no month',['S','W','I','r0','z','f','lat','lon']),('no height',['S','W','I','r0','f','m','lat','lon']),('only snow, ratio',['S','I','r0']),('place only',['I','lat','lon'])): c=sc(list(F)); rep(nm,b,c); C=c if nm=='all' else C
b=b.assign(c=C); b['band']=pd.cut(b.I,[-1,.1,1,3,6,10,60]); print(b.groupby('band',observed=True).agg(n=('y','size'),measured=('y','mean'),today=('I','mean'),new=('c','mean')).round(2)); b['reg']=np.where(b.lon<-117,'Pacific',np.where(b.lat>42,'N Rockies',np.where(b.lat<37,'Southwest','Utah/Colorado')))
for r,t in b.groupby('reg'): rep(r,t,t.c.values); 
t=b[b.I>=6]; print('forecast 6+:',t[['y','I','c']].mean().round(1).to_dict(),len(t)); t=b[b.y>=6]; print('measured 6+:',t[['y','I','c']].mean().round(1).to_dict(),len(t)); hit=lambda v:(((v>=6)&(b.y>=6)).sum(),((v>=6)&(b.y<6)).sum()); print('6in called: right, wrong  today',hit(b.I),'new',hit(b.c),'of',(b.y>=6).sum())
