# which part of the terrain carries it: ridge on groups of features, whole blocks left out, then other winters too
import sys,numpy as np
src=open('gb.py').read().split("mu,sd=")[0].replace("X=np.stack(list(X.values()),1)","names=list(X);X=np.stack(list(X.values()),1)");exec(src)
from sklearn.linear_model import Ridge
mu,sd=X[big].mean(0),X[big].std(0)+1e-9;Z=(X-mu)/sd
F=['south','east','z','steep','over30'];S1=[n for n in names if n.startswith('sx') and n!='sx'];T=[n for n in names if n.startswith('tpi') or n in('t100','t300')];V=[n for n in names if n.startswith('tree')]
def cv(sel,a=1e4):
    A=Z[:,[names.index(n) for n in sel]];p=np.zeros(len(e))
    for w in np.unique(D['win']):
        for k in range(5):
            t=(g!=k)&big&(D['win']!=w);q=(g==k)&(D['win']==w)
            if q.any(): p[q]=Ridge(alpha=a).fit(A[t],e[t]).predict(A[q])
    return s(p),np.corrcoef(p[big],e[big])[0,1]
for n,sel in {'sun, height, steepness':F,'wind exposure, 8 directions':S1,'ridge or hollow, 5 widths':T,'trees nearby':V,'sun+height+trees':F+V,'sun+height+ridge/hollow':F+T,'sun+height+wind':F+S1,'all but trees':F+S1+T,'all':names}.items():
    r=[cv(sel,a) for a in(1e3,1e4,3e4)];print(f'{n:30s}',' '.join(f'{x:5.1f} (r {y:.2f})' for x,y in r))
c=Ridge(alpha=1e4).fit(Z[big],e[big]).coef_;i=np.argsort(-abs(c))[:14];print([(names[k],round(100*c[k],1)) for k in i])
