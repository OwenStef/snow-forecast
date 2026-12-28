import sys,warnings; warnings.filterwarnings('ignore')
from lib import *
from scipy.optimize import minimize
A=pd.read_parquet('out/oA.parquet'); B=pd.read_parquet('out/oB.parquet'); T=np.load('out/B_time.npy'); pos=pd.Series(np.arange(len(T)),index=pd.to_datetime(T,unit='s'))
isw=(p.g=='west-valley').values; us=isw|p.g.isin(['northeast','midwest','mid-atlantic']).values
def pick(o): return (o.known&o.snow.notna()&(o.net=='US')&us[o.i.values]).values
def load(which): # hourly snow water (in), inches and the trailing 24 h snow water, for each row and model
    if which in('fit','w2'):
        k=np.where(pick(B)&((B.start<'2025-05-01') if which=='fit' else (B.start>='2025-11-01')).values)[0]; o=B.iloc[k].reset_index(drop=True); j=pos.reindex(o.start).values.astype(int); src=[(np.load(f'out/B_{m}.npy',mmap_mode='r'),None) for m in MODELS]; ok=j>=24; o,j=o[ok].reset_index(drop=True),j[ok]; out=[]; i=o.i.values
        for c,_ in src: out.append(calc(c[1],c[2],i,j))
        n=[np.load(f'out/Bn_{m}.npy') for m in MODELS]; [x.__setitem__(slice(None),np.nan) if 0 else None for x in out]
        for x,q in zip(out,n): bad=(q[i,j+24]-q[i,j])<24; x[0][bad]=np.nan
        return [(o,out)]
    k=np.where(pick(A)&(A.start>=pd.Timestamp('2026-11-22')).values)[0]; o=A.iloc[k].reset_index(drop=True); hs=((o.start-pd.Timestamp('2026-09-25'))/pd.Timedelta(hours=1)).astype(int).values; i=o.i.values; res=[]
    C=[np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS]
    for L in range(4):
        r=(hs-6)//24-L; h=hs-r*24; res.append((o,[calcA(c,r,i,h) for c in C]))
    return res
def calc(sw,inch,i,j):
    s=np.zeros((len(i),25),'f4'); t=s.copy(); b=s.copy(); 
    for k in range(25): s[:,k]=sw[i,j+k]; t[:,k]=inch[i,j+k]; b[:,k]=sw[i,np.maximum(j+k-24,0)]
    return [np.diff(t,axis=1),((s-b)/25.4)[:,1:]]
def calcA(c,r,i,h):
    s=np.zeros((len(i),25),'f4'); t=s.copy(); b=s.copy()
    for k in range(25): s[:,k]=c[r,1,i,h+k]; t[:,k]=c[r,2,i,h+k]; b[:,k]=c[r,1,i,np.maximum(h+k-24,0)]
    return [np.diff(t,axis=1),((s-b)/25.4)[:,1:]]
def fore(out,wt,sel,kind,x): # the site's average in inches after the correction
    n=0;d=0
    for m,(q,W) in enumerate(out):
        a=q[sel]
        if kind: w=W[sel]; w=np.maximum(w-.5,0) if kind=='above half' else w; a=a*(x[1] if kind=='with factor' else 1)/(1+x[0]*np.maximum(w,0))
        s=a.sum(1); f=np.isfinite(s); n=n+np.where(f,s,0)*wt[sel,m]; d=d+f*wt[sel,m]
    return n/np.where(d>0,d,np.nan)
def stats(f,b,y,day):
    e,g=abs(f-y),abs(b-y); big=y>=6; an=big|(b>=6); q=boot(e-g,day)/g.mean()*100; n=pd.Series(big).groupby(day).sum(); z=lambda v,m:round((v[m].sum()/y[m].sum()-1)*100,1); pc=lambda m:round((e[m].mean()/g[m].mean()-1)*100,1)
    return dict(n=len(y),pct=pc(y>-1),lo=round(np.quantile(q,.05),1),hi=round(np.quantile(q,.95),1),days6=int((n>=3).sum()),n6=int(big.sum()),miss6=pc(big),tot6any=(z(b,an),z(f,an)),tot6meas=(z(b,big),z(f,big)),tot_all=(z(b,y>-1),z(f,y>-1)))
def wts(o,L=0):
    w=isw[o.i.values]; return np.where(w[:,None],W1 if L==0 else W2,EQ),w
elev=p.elev.values; usw=p.id.str.startswith('USW').values
if __name__=='__main__':
    (o,out),=load('fit'); wt,w=wts(o); y=o.snow.values; day=o.start.dt.floor('D').values; ch={}
    # settling: offices that add up readings through the day, against once-a-day observers
    b=fore(out,wt,np.arange(len(o)),None,None); sw=np.zeros(len(o));
    tb=pd.read_parquet('out/ratio_tune.parquet'); tb['usw']=usw[tb.i]; q=tb[(tb.share>.97)&(tb.water>=2.54)&(tb.snow>=.5)&(tb.ro<60)]; q['west']=q.g=='west-valley'; print('SETTLING inches per inch of water, measured and by the rule\n',q.groupby(['west','usw',pd.cut(q.wo,[.09,.3,.6,1,5])]).apply(lambda x:pd.Series(dict(n=len(x),st=x.i.nunique(),obs=x.snow.sum()/x.wo.sum(),rule=(x.r*x.wo).sum()/x.wo.sum()))).round(1).unstack(1).to_string())
    for nm,g in (('West',w),('rest of US',~w)):
        s=np.where(g&(b>.05)|g&(y>0))[0]; r=np.random.default_rng(0); s=np.sort(r.permutation(s)[:30000]); best=None
        for kind,x0 in (('all',[.2]),('above half',[.4]),('with factor',[.2,1.])):
            m=minimize(lambda x:np.nanmean(abs(fore(out,wt,s,kind,np.abs(x))-y[s])),x0,method='Nelder-Mead',options=dict(maxiter=25,xatol=.02,fatol=1e-4)); x=np.abs(m.x).round(2).tolist(); f=fore(out,wt,s,kind,x); k=np.isfinite(f); st=stats(f[k],b[s][k],y[s][k],day[s][k]); ok=st['miss6']<=0 and abs(st['tot6any'][1])<=abs(st['tot6any'][0]); print(nm,kind,x,'ok' if ok else 'fails rule 2',st)
            if ok and (best is None or st['pct']<best[0]): best=(st['pct'],kind,x)
        ch[nm]=best and best[1:]
    print('PICK',ch); import json; json.dump(ch,open('out/wet.json','w'))
