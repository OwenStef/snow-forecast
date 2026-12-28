# Test 1: does each area's past lean (nearby SNOTEL measured / forecast) improve the live forecast? Settings picked on the two winters, judged on fall 2026.
import numpy as np,pandas as pd,warnings;warnings.filterwarnings('ignore')
from lib import *
WT=dict(ecmwf_ifs025=(.7,.5),ecmwf_aifs025_single=(1,1.8),ncep_gfs013=(.8,.7),ncep_nbm_conus=(2.5,2),ncep_hrrr_conus=(1.7,1),dwd_icon=(1,1.1),cmc_gem_gdps_15km=(.7,.8),ukmo_global_deterministic_10km=(1.7,1.8),meteofrance_arpege_world025=(.6,.5),jma_gsm=(.4,.2),cma_grapes_global=(.1,.4))
W=pd.read_pickle('winters.pkl');W['snowtel']=W.src=='snotel';wm=[c[2:] for c in W if c.startswith('P_')]
def blendW(pre,lev):
    n=0.;d=0.;s=W[W.snowtel&W.PRCP.notna()]
    for m in wm:
        x=W[pre+m].values;b=s.PRCP[s['P_'+m].notna()].sum()/s['P_'+m].sum();w=WT[m][0];g=np.isfinite(x);n=n+np.where(g,x*b*w,0);d=d+g*w
    return np.where(d>5,n/np.maximum(d,1e-9),np.nan)
W['F']=blendW('P_',1);W['FW']=blendW('W_',1);W['FI']=blendW('I_',1)
W['season']=np.where(W.t0<1.76e9,1,2)
def blendF(l,kind):
    n=0.;d=0.
    for m in MS:
        z=np.load(f'T_{m}.npz');p,t=z['P'][:,l-1]/25.4,z['T'][:,l-1]
        if kind!='P':p=p*np.clip((2.5-t)/2,0,1)
        if kind=='I':p=p*np.clip(10-.55*t,8,18)
        s=p.sum(1);w=WT[m][0 if l==1 else 1];g=np.isfinite(s);n=n+np.where(g,s*w,0);d=d+g*w
    return np.where(d>.6*sum(v[0 if l==1 else 1] for v in WT.values() ) if l==1 else d>4,n/np.maximum(d,1e-9),np.nan)
la,lo,el=S.lat.values,S.lon.values,S.elev.values*3.28084
DI=np.hypot((la[:,None]-la)*69,(lo[:,None]-lo)*69*np.cos(np.radians(la[:,None])));DZ=abs(el[:,None]-el)
SNO=(S.src=='awdb').values
def lean(t,L,c,own=False,top=None):  # t: rows k,y,f
    O=np.bincount(t.k,t.y,len(S));F=np.bincount(t.k,t.f,len(S));w=np.exp(-DI/L-DZ/3000)*(SNO[None])
    if not own:np.fill_diagonal(w,0);w=w*(DI>.5)
    return (w@O+c)/(w@F+c)
def tab(x,o,f):
    g=x[o].notna()&x[f].notna();return pd.DataFrame(dict(k=x.k[g].values,y=x[o][g].values,f=x[f][g].values))
def res(y,f0,f1,w,big):
    st=(y>=big)|(f0>=big);u=np.unique(w);rng=np.random.default_rng(0);ii=rng.integers(0,len(u),(1000,len(u)))
    def r(s):
        a=np.array([[abs(f1-y)[(w==t)&s].sum(),abs(f0-y)[(w==t)&s].sum()] for t in u]);b=a[ii].sum(1);p=np.nanpercentile((b[:,0]/b[:,1]-1)*100,[2.5,97.5]);return f'{(a[:,0].sum()/a[:,1].sum()-1)*100:+5.1f}% [{p[0]:+.1f},{p[1]:+.1f}]'
    return f'all {r(st|True)} storm {r(st)} total {f0.sum()/y.sum():.2f}->{f1.sum()/y.sum():.2f} obs-big {f0[y>=big].sum()/y[y>=big].sum():.2f}->{f1[y>=big].sum()/y[y>=big].sum():.2f}'
if __name__=='__main__':
    sn=W[W.snowtel];s1,s2=sn[sn.season==1],sn[sn.season==2];print('station lean, winter 1 vs 2: r',end=' ')
    R=[np.log((np.bincount(t.k,t.y,len(S))+1)/(np.bincount(t.k,t.f,len(S))+1)) for t in(tab(s1,'PRCP','F'),tab(s2,'PRCP','F'))];n=[np.bincount(tab(q,'PRCP','F').k,minlength=len(S))>100 for q in(s1,s2)];g=n[0]&n[1];print(round(np.corrcoef(R[0][g],R[1][g])[0,1],2),'sd',R[0][g].std().round(2),'n',g.sum())
    best={}
    for own in(False,True):
        for L in(5,10,20,40):
            for c in(5,20,60,200):
                e=[]
                for a,b in((s1,s2),(s2,s1)):
                    r=lean(tab(a,'PRCP','F'),L,c,own);t=tab(b,'PRCP','F');e.append(abs(t.f*r[t.k]-t.y).sum()/abs(t.f-t.y).sum()-1)
                best[own,L,c]=np.mean(e)*100
        top4=sorted((v,q) for q,v in best.items() if q[0]==own)[:4];print('own station' if own else 'neighbours only',[(q[1:],round(v,2)) for v,q in top4])
    # days in winter: with those settings, storms
    pick={own:min((v,q) for q,v in best.items() if q[0]==own)[1] for own in(False,True)}
    for own in(False,True):
        _,L,c=pick[own]
        for a,b,nm in((s1,s2,'winter 2'),(s2,s1,'winter 1')):
            r=lean(tab(a,'PRCP','F'),L,c,own);g=b.PRCP.notna()&b.F.notna();b=b[g];print(nm,'own' if own else 'neigh',res(b.PRCP.values,b.F.values,b.F.values*r[b.k],(b.t0//604800).values,1))
    T0=tab(sn,'PRCP','F')
    for l in(1,2,3,4):
        FP,FI,FS=[blendF(l,q) for q in 'PIW'];fr=pd.DataFrame(dict(k=k,t=o.t0.values,y=PR,f=FP));ns=o.WTEQ.values/25.4
        print(f'== fall 2026, real forecasts, day {l}')
        sp=awdb&np.isfinite(PR)&np.isfinite(FP)
        def show(nm,rr):   # rr: factor for each row
            for lab,s,y,f,big in(('SNOTEL water',sp,PR,FP,1),('gauge water',~awdb&np.isfinite(PR)&np.isfinite(FP),PR,FP,1),('gauge inches',~awdb&np.isfinite(SN)&np.isfinite(FI),SN,FI,6),('gauge inches >4900ft',~awdb&(elev>1500)&np.isfinite(SN)&np.isfinite(FI),SN,FI,6)):
                print(f'  {nm:22s}{lab:21s} n{s.sum():6d}',res(y[s],f[s],(f*rr)[s],wk[s],big))
        for own in(False,True):_,L,c=pick[own];r=lean(T0,L,c,own);show('winters '+('own' if own else 'neighbours'),r[k])
        # this season so far: forecasts verified before the run
        tr=pd.DataFrame(dict(k=k,y=PR,f=FP,wk=wk))[sp];rr=np.ones(len(k));_,L,c=pick[False]
        for t in np.unique(wk):
            q=tr[tr.wk<t-0]; q=q[q.wk<=t-1]
            if len(q)>500:rr[wk==t]=lean(q,L,c)[k[wk==t]]
        show('season so far neigh',rr)
        _,L,c=pick[False];reg_=np.ones(len(k));show('winters, half strength',np.sqrt(lean(T0,L,c)[k]))
