import pandas as pd,numpy as np,itertools,sys
D=sys.argv[1];O=sys.argv[2]
c=pd.read_csv(f'{D}/clb/COL/CRYOBSCLIM.CLB.COL.csv',sep=';');c.columns=['t','dir','w','hw','hs','f','hf','fi','f1','type']
c.t=pd.to_datetime(c.t,format='%d/%m/%Y %H:%M')
c['w10']=c.w*np.log(10/.001)/np.log(c.hw.clip(1)/.001)   # to 10 m height, 1 mm roughness
ok=c.w.notna()&c.fi.notna();print('readings',len(c),'valid',ok.sum(),'windy readings (>10 m/s) valid',round(ok[c.w>10].mean(),2),'calm',round(ok[c.w<=10].mean(),2))
c['h']=c.t.dt.floor('h');g=c[ok].groupby('h');h=g.agg(w=('w10','mean'),raw=('w','mean'),fi=('fi','mean'),dir=('dir','median'),n=('w','size'));h=h[h.n>=4]
l=pd.read_csv(f'{D}/clb/LACBLANC/CRYOBSCLIM.CLB.LACBLANC.csv',sep=';');l.columns=['t','ta','w','g','wn','dir','hs'];l.t=pd.to_datetime(l.t);print('Lac Blanc to',l.t.max())
L=l.set_index('t').resample('h').agg({'ta':'mean','hs':'median','g':'max','w':'mean'});L.ta-=273.15
hs=L.hs.rolling(5,center=True,min_periods=2).median();L['new72']=(hs-hs.rolling(72,min_periods=36).min()).clip(0)
L['thaw']=(L.ta.rolling(72,min_periods=36).max()>0).astype(float)
L['up6']=hs-hs.shift(6)   # SAFRAN's precipitation columns are all zero in the published file, so snow depth stands in
h=h.join(L[['ta','new72','thaw','up6','g']]);h['win']=h.index.year+(h.index.month>6)
MPH=2.23694
print('hours',len(h));print(h.groupby('win').agg(n=('w','size'),wind=('w','mean'),drift=('fi',lambda x:(x>=1).mean()),flux=('fi','mean')).round(2).to_string())
h['mph']=h.w*MPH;B=[0,5,10,15,20,25,30,35,40,80];b=pd.cut(h.mph,B,right=False)
T=h.groupby(b,observed=True).agg(hours=('fi','size'),drift03=('fi',lambda x:(x>=.3).mean()),drift1=('fi',lambda x:(x>=1).mean()),drift3=('fi',lambda x:(x>=3).mean()),mean_flux=('fi','mean'));T['share_of_snow_moved']=h.groupby(b,observed=True).fi.sum()/h.fi.sum();T['share_of_hours']=T.hours/len(h)
dry=h[h.up6<=.01];bd=pd.cut(dry.mph,B,right=False);T['hours_depth_not_rising']=dry.groupby(bd,observed=True).size();T['drift1_depth_not_rising']=dry.groupby(bd,observed=True).fi.apply(lambda x:(x>=1).mean())
print(T.round(3).to_string());T.round(3).to_csv(O+'/drift-by-wind-speed.csv')
x=h[(h.mph>=15)&(h.fi>0)];print('exponent of flux on wind, hourly 15+ mph, bin means:',np.polyfit(np.log(T.mean_flux.index.map(lambda i:i.mid).astype(float)[3:8]),np.log(T.mean_flux.values[3:8]),1)[0].round(2))
srt=h.fi.sort_values(ascending=False).cumsum()/h.fi.sum();print('share moved in top 1,5,10% hours',[round(srt.iloc[int(len(h)*q)],2) for q in(.01,.05,.1)])
for k,q in {'fresh, no thaw':(h.new72>=.1)&(h.thaw==0),'fresh, thawed':(h.new72>=.1)&(h.thaw==1),'old, no thaw':(h.new72<.03)&(h.thaw==0),'old, thawed':(h.new72<.03)&(h.thaw==1)}.items():
    y=h[q];print(k.ljust(16),y.groupby(pd.cut(y.mph,[0,10,15,20,25,30,40,80],right=False),observed=True).fi.agg(lambda x:f'{(x>=1).mean():.2f} ({len(x)})').to_dict())
# rules
def csi(p,y):return (p&y).sum()/max(1,(p|y).sum())
u=h.dropna(subset=['ta','new72','thaw']).copy();tr,te=u[u.win<=2016],u[u.win>=2017];print('fit',len(tr),'test',len(te))
W=np.arange(3,18,.25)
def fit(cond,thr):
    y=(tr.fi>=thr).values;best=None
    if cond=='A':
        k=max(W,key=lambda a:csi(tr.w.values>=a,y));return lambda d:d.w.values>=k,k
    if cond=='B':
        k=max(((a,m,q) for a in np.arange(4,14,.5) for m in(-.1,0,.05,.1,.2,.3) for q in(0,.005,.01,.02)),key=lambda k:csi(tr.w.values>=k[0]+k[1]*tr.ta.values+k[2]*tr.ta.values**2,y));return lambda d:d.w.values>=k[0]+k[1]*d.ta.values+k[2]*d.ta.values**2,k
    if cond=='C':
        f=lambda d,k:d.w.values>=np.where(d.new72>=.05,k[0],k[1])+k[2]*d.thaw.values
        k=max(itertools.product(np.arange(4,14,.5),np.arange(4,16,.5),np.arange(0,5,.5)),key=lambda k:csi(f(tr,k),y));return lambda d:f(d,k),k
    X=lambda d:np.c_[np.ones(len(d)),np.log(d.w.clip(.5)),d.w/10,d.ta/10,(d.ta/10)**2,d.new72.clip(0,1),d.thaw,d.w/10*d.new72.clip(0,1)]
    A=X(tr);b=np.zeros(A.shape[1])
    for _ in range(40):
        p=1/(1+np.exp(-A@b));b+=np.linalg.solve(A.T@(A*(p*(1-p))[:,None])+1e-3*np.eye(len(b)),A.T@(y-p)-1e-3*b)
    P=1/(1+np.exp(-A@b));k=max(np.arange(.1,.9,.02),key=lambda q:csi(P>=q,y));return lambda d:1/(1+np.exp(-X(d)@b))>=k,(round(k,2),b.round(2))
rng=np.random.default_rng(1);wins=te.win.unique()
for thr in(1,.3,3):
    y=te.fi.values>=thr;base=None
    for r in'ABCD':
        f,k=fit(r,thr);p=f(te);
        if r=='A':base=p;cut=k
        def d(ix):return csi(p[ix],y[ix])-csi(base[ix],y[ix])
        idx={w:np.where(te.win==w)[0] for w in wins};bs=[d(np.concatenate([idx[w] for w in rng.choice(wins,len(wins))])) for _ in range(500)]
        print('flux>=',thr,r,k,'skill',round(csi(p,y),3),'right',(p&y).sum(),'missed',(~p&y).sum(),'false',(p&~y).sum(),'gain',round(d(np.arange(len(y))),3),np.percentile(bs,[2.5,97.5]).round(3))
    if thr==1:C1=cut
# second place
m=pd.read_excel(f'{D}/envi/massflux.xlsx',header=None);w=pd.read_excel(f'{D}/envi/windspeed.xlsx',header=None);q=pd.DataFrame({'t':m[0],'f':m[1],'w':w[1]}).dropna().set_index('t').resample('h').mean().dropna()
print('Gotschnagrat hours',len(q),q.describe().round(2).to_string());y=q.f>=1
for k in(C1,C1*np.log(.6/.001)/np.log(10/.001)):print('cut',round(k,1),'skill',round(csi(q.w>=k,y),3),'right',((q.w>=k)&y).sum(),'missed',((q.w<k)&y).sum(),'false',((q.w>=k)&~y).sum())
print(q.groupby(pd.cut(q.w,[-1,2,4,6,8,10,12,40])).f.agg(['size','mean',lambda x:(x>=1).mean()]).round(2))
# lee direction & gust ratio
r=h[(h.g>0)&(h.w>5)];print('hourly peak gust (Lac Blanc) / mean wind (Col, 10 m)',(r.g/r.w).median().round(2))
dd=pd.cut(h.dir,range(0,361,45),right=False);print((h.groupby(dd,observed=True).fi.sum()/h.fi.sum()).round(2).to_dict())
h.round(3).to_csv(O+'/col-du-lac-blanc-hourly.csv')
