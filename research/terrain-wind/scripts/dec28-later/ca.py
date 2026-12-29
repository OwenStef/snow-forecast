import sys; sys.path.insert(0,'/home/user/ea'); sys.path.insert(0,'.')
import numpy as np,pandas as pd,re; src=open('/home/user/ea/east.py').read(); src=src[:src.index("if __name__")].replace("n=np.load('fc/st_nbm24.npz'); k=","n=None; k=None if True else ").replace("z['t']=np.r_[n['t'],z['t'][k]]; z['p']=np.c_[n['p'],z['p'][:,k]]; z['c']=np.c_[n['c'],z['c'][:,k]]","")
exec(src)
P0=(2.5,10); P1_=(2,9)
def iw(x,t,E,r0):
    if E>=2.5: return x/25.4*np.clip((2.5-t)/2,0,1)*np.clip(10-.55*t,8,18)
    r=np.where(t<=-3,np.clip(10-.55*t,8,18),np.maximum(r0-(11.65-r0)/3*t,5)); return x/25.4*np.clip((E-t)/2,0,1)*r
G=pd.read_parquet('obs/ghcn.parquet'); G=G[G.ID.isin(ix)]; G['i']=G.ID.map(ix); G['day']=(pd.to_datetime(G.DATE.astype(str))).values.astype('datetime64[s]').astype('int64'); w=G.pivot_table(index=['i','day'],columns='ELEMENT',values='DATA_VALUE').reset_index()
w=w[w.SNOW.notna()]; res=[]; cum={}
for l,(a,b) in SP.items():
    s=pd.date_range(a,b,freq='h').astype('datetime64[s]').astype('int64').values; A=[np.zeros((len(p),len(s))) for _ in range(4)]; n=A[0].copy()
    for m in MODELS:
        x,t=series(m,s); f=np.isfinite(x)&np.isfinite(t); n+=f
        for q,v in enumerate((x,iw(x,t,*P0),iw(x,t,*P1_),x*t)): A[q]+=np.where(f,v,0)
    ok=n>=6; C=[np.concatenate([np.zeros((len(p),1)),np.cumsum(np.where(ok,v/np.maximum(n,1),0),1)],1) for v in A]+[np.concatenate([np.zeros((len(p),1)),np.cumsum(ok,1)],1)]; cum[l]=(s,C)
OFF=list(range(-18,49,6))
def at(d,l,off): # window: starts off hours after 00Z of the labelled day, 24 h
    s,C=cum[l]; j=(d.day.values+off*3600-s[0])//3600+1; k=(j>=1)&(j+24<C[0].shape[1]); j=np.where(k,j,1).astype(int); i=d.i.values; V=[c[i,j+24]-c[i,j] for c in C]; return [np.where(k&(V[4]>=24),v,np.nan) for v in V[:4]]
best={}
for i,g in w[w.PRCP.notna()].groupby('i'):
    sc=[]
    for off in OFF:
        X=np.concatenate([at(g,l,off)[0] for l in SP]); Y=np.concatenate([g.PRCP.values/10.]*3); k=np.isfinite(X); sc.append(np.corrcoef(np.sqrt(X[k]),np.sqrt(Y[k]))[0,1] if k.sum()>60 and Y[k].std()>0 else np.nan)
    if np.isfinite(sc).any(): best[i]=(OFF[int(np.nanargmax(sc))],np.nanmax(sc))
print('chosen start hour',pd.Series([v[0] for v in best.values()]).value_counts().to_dict(),'median r',round(np.median([v[1] for v in best.values()]),2))
R=[]
for l in SP:
    for off in OFF:
        d=w[w.i.map(lambda i:best.get(i,(None,0))[0]==off and best[i][1]>.4)]
        if len(d): W,a,b,T=at(d,l,off); R.append(pd.DataFrame(dict(i=d.i.values,u=d.day.values,y=d.SNOW.values/25.4,w=W/25.4,x=a,c=b,t=T/np.maximum(W,1e-3),set=l)))
P=pd.concat(R).dropna(); P=P[P.y<=48]; reg=p.reg.values[P.i]; P['reg']=reg; P.loc[P.reg=='alaska',['x','c']]*=.7
for r in('canada-east','canada-bc','canada-alberta','alaska'):
    q=P[P.reg==r]; print('==',r,q.i.nunique(),'stations'); rep(r+' all',q.y.values,q.x.values,q.c.values,q.u.values//86400)
    for l in SP: z=q[q.set==l]; rep('   '+l,z.y.values,z.x.values,z.c.values,z.u.values//86400) if len(z)>200 else None
    for a,b in((-60,-6),(-6,-3),(-3,-1),(-1,0),(0,1),(1,2),(2,30)): z=q[(q.t>a)&(q.t<=b)&(q.w>.02)]; print(f'   {a} to {b} C: measured {z.y.sum():.0f}, ours/measured {z.x.sum()/max(z.y.sum(),1):.2f} -> {z.c.sum()/max(z.y.sum(),1):.2f}')
