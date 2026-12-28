from sl2 import *
f=lambda g:f'{int(g.y.sum())}/{len(g)}'; q=A[A.lift.isin(L)]; print(q.gmean.quantile([.5,.75,.9,.95]).round().to_dict(),q.gust.quantile([.5,.75,.9]).to_dict())
print(q.groupby(['lift',pd.cut(q.gmean,[0,20,30,40,50,90])]).apply(f).unstack().to_string())
z=q[q.gmean.between(28,45)]; S=pd.cut(z.d850,[-1,60,150,195,255,285,361],labels=['N-NE','E-SE','S','SW','W','WNW-N']); print('gust 28-45'); print(z.groupby(['lift',S]).apply(f).unstack().to_string()); print(z.groupby(S).gmean.mean().round(1).to_dict(), z.groupby(S).t2.mean().round().to_dict())
for l in L:
    k=A[A.lift==l]; G=k.gmean.values; r=np.radians(k.d850.values); m=mp(SS(),LR()).fit(np.c_[G,G*np.sin(r),G*np.cos(r)],k.y); x=np.arange(10,100); o=[]
    for n,d in(('S',180),('SW',225),('W',270),('NW',315),('N',0)):
        a=np.radians(d); p=m.predict_proba(np.c_[x,x*np.sin(a),x*np.cos(a)])[:,1]; o.append(n+' '+(str(x[np.argmax(p>=.5)]) if p.max()>=.5 else '-'))
    m0=mp(SS(),LR()).fit(G[:,None],k.y); p=m0.predict_proba(x[:,None])[:,1]; print(l,'50% gust: any',x[np.argmax(p>=.5)],o)
