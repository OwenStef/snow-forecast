from sb2 import *
print('\n=== E4'); LL=['FourRunner Quad','Mansfield Gondola','Sensation Quad','Sunny Spruce Quad']
q=ga[(ga.resort=='stowe')&ga.lift.isin(LL)].drop(columns=['wk','dec']).merge(S,on=['resort','day']).dropna(subset=['x','lo']); q['e']=cold(q); t=q[q.day<'2026-10']; z=q[q.day>'2026-10']; m=ft(t,LL); m0=ft(t,LL,False); ms=lambda m,z:round(((pp(m,z)-z.y)**2).mean(),4)
print('Dec cold',ms(m,z),'gust',ms(m0,z),'said',pp(m,z).sum().round(1),pp(m0,z).sum().round(1),z.y.sum())
for l in range(1,6): k=z.drop(columns=['x','snow','lo','e']).merge(XR[(XR.resort=='stowe')&(XR.lead==l)][['day','x']],on='day').merge(R[(R.resort=='stowe')&(R.lead==l)][['day','lo']],on='day').dropna(subset=['x']); k['e']=cold(k); print(l,len(k),ms(m,k),ms(m0,k))
q['wk']=pd.to_datetime(q.day).dt.strftime('%G%V')
q=q.reset_index(drop=True)
for sd in range(4):
    F=fo(q.wk.values,sd); a,b=np.zeros(len(q)),np.zeros(len(q))
    for f in np.unique(F): i=F!=f; a[~i]=pp(ft(q[i],LL),q[~i]); b[~i]=pp(ft(q[i],LL,False),q[~i])
    print(sd,'better',boot((b-q.y)**2-(a-q.y)**2,q.wk.values),*[f'{l} {boot(((b-q.y)**2-(a-q.y)**2)[q.lift==l].values,q.wk.values[q.lift==l]):.2f}' for l in LL],round(a.sum(),1),round(b.sum(),1),q.y.sum())
print(ft(q,LL))
