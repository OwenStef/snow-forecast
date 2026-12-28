# J5's gain re-examined: "big day" was defined with today's forecast, which J5 sees, so it could learn the definition. Fair scores here.
from joint import *
a,b=d[d.win==0].copy(),d[d.win==1].copy(); F1=['S','I','r0']; F2=['S','W','I','r0','z','f','m','lat','lon']; F3=['S','W','I','r0','z','f']
def tr(t,F,l,w=None): return HG(loss=l,max_iter=120,learning_rate=.05,max_leaf_nodes=8,min_samples_leaf=200,l2_regularization=10,random_state=0).fit(t[F],t.y-t.I,sample_weight=w)
def run(F,l,w=False):
    c=np.zeros(len(b))
    for q in range(5):
        te=(b.fold==q).values; t=a[a.fold!=q]; e=abs(t.I-t.y); ww=(np.where(t.big,.5/e[t.big].mean()/t.big.sum(),0)+.5/e.mean()/len(t)) if w else None; c[te]=np.maximum(b.I.values[te]+tr(t,F,l,None if ww is None else ww/ww.mean()).predict(b[te][F]),0)
    return c
y=b.y.values; I=b.I.values
def ets(v,k): h=((v>=k)&(y>=k)).sum(); fa=((v>=k)&(y<k)).sum(); m=((v<k)&(y>=k)).sum(); r=(h+fa)*(h+m)/len(y); return (h-r)/(h+fa+m-r),h,fa
def boot2(e,e0):
    u,ii=np.unique(b.day.values,return_inverse=True); A=np.bincount(ii,e-e0); C=np.bincount(ii,e0); r=np.random.default_rng(0).integers(0,len(u),(2000,len(u))); return np.quantile(100*A[r].sum(1)/C[r].sum(1),[.025,.975]).round(1)
V={'today':I,'J5 as judged':run(F2,'absolute_error',True),'tree, fair, average miss':run(F2,'absolute_error'),'tree, fair, squared miss':run(F2,'squared_error'),'same, no place or month':run(F3,'squared_error'),'water only':I*b.f1.values}
for n,c in V.items():
    e,e0=abs(c-y),abs(I-y); m6=y>=6; s=(c-y)**2; s0=(I-y)**2; mid=(I>=3)&(I<6); E=[ets(c,k) for k in(3,6,10)]
    print(f'{n:26s} all {100*(e.mean()/e0.mean()-1):+.1f}% {boot2(e,e0)} squared {100*(s.mean()/s0.mean()-1):+.1f}% {boot2(s,s0)} | measured 6+ {100*(e[m6].mean()/e0[m6].mean()-1):+.1f}% | forecast 3-6: miss {100*(e[mid].mean()/e0[mid].mean()-1):+.1f}% | 3/6/10 in skill '+' '.join(f'{x[0]:.3f}' for x in E)+f' | 6in right {E[1][1]} wrong {E[1][2]} | total {100*(c.sum()/y.sum()-1):+.0f}%')
