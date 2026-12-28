# storm correction, daily: yesterday's miss at nearby stations -> today's and tomorrow's forecast
from lib import *
import warnings;warnings.filterwarnings('ignore')
WT=dict(ecmwf_ifs025=(.7,.5),ecmwf_aifs025_single=(1,1.8),ncep_gfs013=(.8,.7),ncep_nbm_conus=(2.5,2),ncep_hrrr_conus=(1.7,1),dwd_icon=(1,1.1),cmc_gem_gdps_15km=(.7,.8),ukmo_global_deterministic_10km=(1.7,1.8),meteofrance_arpege_world025=(.6,.5),jma_gsm=(.4,.2),cma_grapes_global=(.1,.4))
def live(l,kind='P'):
    n=0;d=0
    for m in MS:
        z=np.load(f'T_{m}.npz');p=z['P'][:,l-1]/25.4
        if kind=='W':p=p*np.clip((2.5-z['T'][:,l-1])/2,0,1)
        p=p.sum(1);w=WT[m][0 if l==1 else 1];g=np.isfinite(p);n=n+np.where(g,p,0)*w;d=d+g*w
    return np.where(d>3,n/np.maximum(d,1e-9),np.nan)
if __name__=='__main__':
    F1,F2=live(1),live(2);W1=live(1,'W');rows=np.where(awdb)[0];K=np.unique(k[rows]);pos={a:i for i,a in enumerate(K)};nd=day.max()-D0+3
    def G(v):
        g=np.full((len(K),nd),np.nan);g[[pos[a] for a in k[rows]],day[rows]-D0]=v[rows];return g
    Y,f1,f2,Ysw,w1=G(PR),G(F1),G(F2),G(SW),G(W1);u=np.c_[S.lat[K]*69,S.lon[K]*69*np.cos(np.radians(S.lat[K]))];d=np.hypot(*(u[:,None]-u[None]).transpose(2,0,1));el=S.elev.values[K]*3.28
    d=d+np.abs(el[:,None]-el[None])/300
    WK=np.arange(nd)//7
    def near(R,own):
        w=np.exp(-d/R)*(d<3*R)
        if not own:np.fill_diagonal(w,0)
        ok=np.isfinite(Y)&np.isfinite(f1);y=w@np.where(ok,Y,0);f=w@np.where(ok,f1,0);s=w@ok;return np.where(s>.3,y/s,np.nan),np.where(s>.3,f/s,np.nan)
    def ev(nm,tgt,base,lag,own):
        C={}
        for R in(8,15,30):
            yA,fA=near(R,own);yA=np.pad(yA,((0,0),(lag,0)),constant_values=np.nan)[:,:nd];fA=np.pad(fA,((0,0),(lag,0)),constant_values=np.nan)[:,:nd]
            for kk in(.1,.25,.5,1):
                r=(yA+kk)/(fA+kk)
                for al in(.15,.3,.5,.75,1):C[R,kk,al]=np.where(np.isfinite(r),np.clip(r,.4,2.5)**al,1)*base
        wetA=np.nan_to_num(np.maximum(yA,fA))>=.25
        ok=np.isfinite(tgt)&np.isfinite(base);y=np.where(ok,tgt,0);b=np.where(ok,base,0);st=ok&((y>=.5)|(b>=.5));inst=ok&wetA&(b>=.1);uw=np.unique(WK)
        e=lambda f,g,p:np.array([(np.abs(np.where(ok,f,0)-y)**p*(g&(WK==t))).sum() for t in uw])
        tab={c:(e(f,ok,1),e(f,ok,2)) for c,f in C.items()};b1,b2=e(b,ok,1),e(b,ok,2);f=b.copy();ch=[]
        for i,t in enumerate(uw):
            tr=np.abs(uw-t)>1;c=min(C,key=lambda c:tab[c][0][tr].sum()/b1[tr].sum()+tab[c][1][tr].sum()/b2[tr].sum());f=np.where(WK==t,C[c],f);ch.append(c)
        ii=np.random.default_rng(0).integers(0,len(uw),(800,len(uw)));out=[]
        for n,g,p in(('all',ok,1),('storm',st,1),('mid-storm',inst,1),('mse',ok,2)):
            a,q=e(f,g,p),e(b,g,p);z=np.percentile((a[ii].sum(1)/q[ii].sum(1)-1)*100,[5,95]);out.append(f'{n} {(a.sum()/q.sum()-1)*100:+.1f}[{z[0]:+.1f},{z[1]:+.1f}]')
        print(f'{nm:34s}',' '.join(out),'n mid-storm',inst.sum(),'pick',max(set(ch),key=ch.count),'bias',round(b.sum()/y.sum(),2),round(np.where(ok,f,0).sum()/y.sum(),2))
        bc=sorted(C,key=lambda c:tab[c][0].sum())[0];print('     best possible in-sample',bc,round((tab[bc][0].sum()/b1.sum()-1)*100,1))
    ev('water day1, neighbours',Y,f1,1,False);ev('water day1, own+neighbours',Y,f1,1,True);ev('water day2, neighbours',Y,f2,2,False);ev('snow water day1, neighbours',Ysw,w1,1,False);ev('snow water day1, own',Ysw,w1,1,True)
    # permanent local habit vs this storm: same, after dividing out each station's own long-run ratio
    r=lambda a:np.nansum(a,1)
    ok=np.isfinite(Y)&np.isfinite(f1);hab=(np.where(ok,Y,0).sum(1)+2)/(np.where(ok,f1,0).sum(1)+2);print('station long-run obs/fc spread',np.percentile(hab,[10,25,50,75,90]).round(2))
    res=np.log((Y+.1)/(f1*hab[:,None]+.1));w=(np.maximum(Y,f1)>=.25);a,b_=res[:,:-1],res[:,1:];q=w[:,:-1]&w[:,1:]&np.isfinite(a)&np.isfinite(b_);print('day-to-day correlation of the miss: habit removed',np.corrcoef(a[q],b_[q])[0,1].round(3),'n',q.sum());res=np.log((Y+.1)/(f1+.1));a,b_=res[:,:-1],res[:,1:];print('raw',np.corrcoef(a[q],b_[q])[0,1].round(3))
