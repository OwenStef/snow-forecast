# questions 3 and 5: dry days, and storm odds from disagreement. python3 q35.py tune | check
import sys,json,os
from lib import *
from math import erf
from scipy.optimize import minimize
from scipy.special import ndtr
M=np.load('out/M.npy',mmap_mode='r'); O=obs(); F='out/fit35.json'
R=[i for i,d in enumerate(RUNS) if os.path.exists(f'out/E_{d:%Y%m%d}.npy')]
KIND={'SNOTEL':(WEST,0,2,(2.54,15.24,30.48),2.54),'observers':(OBSW,1,3,(1,6,12),1)} # stations, index in E, observations, amounts, "1 in"
def load(w,j,name): # one winter, lead j (0: day 2, 1: day 5)
    m,e,s,amt,one=KIND[name]; L=(2,5)[j]; st=np.where(m)[0]; r=[i for i in R if WIN[i]==w]; E=np.stack([np.load(f'out/E_{RUNS[i]:%Y%m%d}.npy',mmap_mode='r')[j,e][:,st] for i in r]); y=pair(O[s],O[0],L)[np.ix_(r,st)]
    X=np.asarray(M[r,L-1][:,:,(1 if e==0 else 2)][:,:,st]); a=mix(X[:,:3],(np.array(W3) if L<=4 else EQ)) # the stand-in for the site's average
    day=np.repeat((RT[r]+pd.Timedelta(days=L-1)).values[:,None],len(st),1); ok=np.isfinite(y)&np.isfinite(a)&np.isfinite(E).all(1); k,i=np.where(ok); return dict(E=E[k,:,i],y=y[k,i],a=a[k,i],X=X[k,:,i],day=day[k,i],st=st[i],amt=amt,one=one)
def center(x): # odds.mjs: runs moved so their average is the site's
    m=x['E'].mean(1); k=np.where(m>.05*x['one'],(x['a']/np.maximum(m,1e-6)).clip(.5,2.5),1); return x['E']*k[:,None]
def crps(mu,s,y): # bell curve cut off at zero
    s=np.maximum(s,1e-3); phi=lambda z:np.exp(-z*z/2)/np.sqrt(2*np.pi); a=-mu/s; z=(y-mu)/s; A=ndtr(a); return s*(z*(2*ndtr(z)-1)+2*phi(z)-a*A*A-2*phi(a)*A-(1-ndtr(np.sqrt(2)*a))/np.sqrt(np.pi)) 
def crpsE(E,y):
    s=np.sort(E,1); n=s.shape[1]; return abs(E-y[:,None]).mean(1)-(s*(2*np.arange(1,n+1)-n-1)).sum(1)/n**2
def spread(x,which): return x['E'].std(1) if which=='E1' else np.nanstd(x['X'],1)
def fitE(xs,which):
    def f(t): return sum((lambda m,s:crps(t[0]*x['one']+t[1]*m,abs(t[2])*x['one']+abs(t[3])*s,x['y']).mean()/x['base'])(x['a'],spread(x,which)) for x in xs)
    for x in xs: x['base']=crpsE(center(x),x['y']).mean()
    r=minimize(f,[-.1,1,.2,1],method='Nelder-Mead',options=dict(maxiter=400,xatol=1e-3,fatol=1e-5)); return r.x.tolist(),r.fun/len(xs)
def params(x,t,which): return t[0]*x['one']+t[1]*x['a'],np.maximum(abs(t[2])*x['one']+abs(t[3])*spread(x,which),1e-3)
LIM=(.05,.1,.15,.2,.3,.4)
def dry(x,c): z=(x['E']>=.1*x['one']).mean(1)<c; return np.where(z,0,x['a']),z
def dryrow(x,c):
    f,z=dry(x,c); r=compare(f,x['a'],x['y'],x['day'],big=6*x['one']); z=z&(x['a']>0); r['zeroed']=round(z.mean()*100,1); r['had_1in']=round((x['y'][z]>=x['one']).mean()*100,2); return r
def brier(x,q): return [np.mean((q[:,k]-(x['y']>=t-.01))**2) for k,t in enumerate(x['amt'])]
def oddsnow(x): C=center(x); return np.stack([(C>=t).mean(1) for t in x['amt']],1)
def oddsnew(x,t,which,fac=None):
    m,s=params(x,t,which); m=m if fac is None else m*fac[x['st']]; return np.stack([1-ndtr((a-m)/s) for a in x['amt']],1),m,s
def factors(x,m): # one per station, pulled toward 1 as if 10 average days had matched
    f=np.ones(N); g=np.maximum(m,0); k=10*x['y'].mean(); a=np.bincount(x['st'],x['y'],N); b=np.bincount(x['st'],g,N); return (a+k)/(b+k)
if __name__=='__main__':
    J=((0,2),(1,5))
    if sys.argv[1]=='tune':
        X={(n,j):load(TUNE,j,n) for n in KIND for j,_ in J}; T={'dry':{}, 'emos':{}}
        for j,L in J:
            print('3. day',L,'tuning winter'); res={}
            for c in LIM:
                a=dryrow(X['observers',j],c); b=dryrow(X['SNOTEL',j],c); ok=all(abs(r['tot_new'])<=abs(r['tot_old'])+1 and r['had_1in']<3 for r in(a,b)); res[c]=(a['pct'],ok); print(f'  under {c:.0%} observers',a); print('            SNOTEL   ',b,'meets the limits' if ok else 'fails a limit')
            good=[c for c in LIM if res[c][1]]; T['dry'][L]=min(good,key=lambda c:res[c][0]) if good else None; print('  chosen',T['dry'][L])
            xs=[X[n,j] for n in KIND]; e={}
            for w in('E1','E2'): e[w]=fitE(xs,w); print('5. day',L,w,'CRPS against today',round(e[w][1],4),[round(v,3) for v in e[w][0]])
            b=min(e,key=lambda k:e[k][1]); u=[]
            for x in xs: # the factor is learned on every other run and scored on the rest
                d=np.unique(x['day'],return_inverse=True)[1]%2; m,s=params(x,e[b][0],b); q=0
                for h in(0,1): t=d==h; f=factors({k:v[t] if k in('y','st') else v for k,v in x.items()},m[t]); z=~t; q+=crps(m[z]*f[x['st'][z]],s[z],x['y'][z]).sum()
                u.append(q/len(x['y'])/x['base'])
            print('   E3, one factor per station:',round(np.mean(u),4)); use3=np.mean(u)<e[b][1]*.995; T['emos'][L]=dict(which=b,t=e[b][0],station=bool(use3)); print('  judged:',b,'+ station' if use3 else '')
        json.dump(T,open(F,'w'),default=float)
    else:
        T=json.load(open(F))
        for w in(TUNE,*CHECK):
            print(f'\n{NAME[w]}'+(' (tuning winter)' if w==TUNE else ''))
            for j,L in J:
                c=T['dry'][str(L)]; e=T['emos'][str(L)]; ch=[]
                print(f' 3. day {L}: zero when the chance of any snow is under {c}')
                for n in KIND:
                    x=load(w,j,n); print(f'    {n:10s}',dryrow(x,c) if c else 'no limit qualified')
                print(f' 5. day {L}: storm odds, {e["which"]}{" with station factors" if e["station"] else ""}, against today'); D=[]
                for n in KIND:
                    x=load(w,j,n); f=None
                    if e['station']: z=load(TUNE,j,n); f=factors(z,params(z,e['t'],e['which'])[0])
                    p0=oddsnow(x); p1,m,s=oddsnew(x,e['t'],e['which'],f); b0,b1=brier(x,p0),brier(x,p1); Y=np.stack([x['y']>=t-.01 for t in x['amt']],1); d=((p1-Y)**2).sum(1)-((p0-Y)**2).sum(1); D.append((d,((p0-Y)**2).sum(1),x['day'])); lo,hi=boot(d,D[-1][1],x['day']); ch.append((b0,b1))
                    print(f'    {n:10s} n={len(Y)} squared error {(sum(b1)/sum(b0)-1)*100:+.1f}% ({lo:+.1f} to {hi:+.1f}); by amount',[f'{(q/p-1)*100:+.1f}%' for p,q in zip(b0,b1)],f'CRPS {(crps(m,s,x["y"]).mean()/crpsE(center(x),x["y"]).mean()-1)*100:+.1f}%; days with 6 in at 3+ stations',int((pd.Series(Y[:,1]).groupby(x['day']).sum()>=3).sum()))
                    q=(p0[:,0]>=.05)&(p0[:,0]<=.4); none=(x['E']>=.1*x['one']).mean(1)<.02; print(f'      where the site says 5 to 40% for 1 in: said {p0[q,0].mean():.2f}, new {p1[q,0].mean():.2f}, happened {Y[q,0].mean():.2f} (n={q.sum()}); nearly no run: new chance {p1[none,0].mean():.3f}, happened {Y[none,0].mean():.3f}')
                    for k,a in((0,'1 in'),(1,'6 in')):
                        for t,pp in(('today',p0),('new',p1)): b=pd.cut(pp[:,k],[-1,.05,.2,.4,.6,.8,.95,1.01]); g=pd.DataFrame(dict(s=pp[:,k],y=Y[:,k])).groupby(b,observed=True).agg(['mean']); print(f'        {a} {t:6s} said/happened',' '.join(f'{a_:.2f}/{b_:.2f}' for a_,b_ in g.values))
                dd=np.concatenate([d/o.sum() for d,o,_ in D]); oo=np.concatenate([o/o.sum() for _,o,_ in D]); lo,hi=boot(dd,oo,np.concatenate([q for *_,q in D])); print(f'    both kinds together {dd.sum()/oo.sum()*100:+.1f}% ({lo:+.1f} to {hi:+.1f}); by amount',[f'{np.mean([b1[k]/b0[k] for b0,b1 in ch])*100-100:+.1f}%' for k in range(3)])
