from joint import *
from lib import W2,EQ
from build import EL,file,hourly,parts
import sys
TW=np.array([.98,.5,.5,4.3,.5,1.2,.5,.6,.65,.5,.75]) # mean of high and low weights
N=len(p); R25=lambda P1,t:np.where(np.isfinite(P1)&np.isfinite(t),P1/25.4*np.clip((2.5-t)/2,0,1)*np.clip(10-.55*t,8,18),np.nan)
def cs(T,w): f=np.isfinite(T); return (np.where(f,T,0)*w[:,None,None]).sum(0)/np.where((f*w[:,None,None]).sum(0)>0,(f*w[:,None,None]).sum(0),np.nan)
def variants(Pm,T): # model,station,hour -> variant,model,station,hour inches
    c1,c2=cs(T,EQ),cs(T,TW); return [R25(Pm,T),R25(Pm,np.broadcast_to(c1,T.shape)),R25(Pm,np.broadcast_to(c2,T.shape)),R25(Pm,.5*T+.5*c2)]
VN=['C0','C1','C2','C3']
def rep(l,y,x,c,day):
    e,e0=abs(c-y),abs(x-y); u,ii=np.unique(day,return_inverse=True); r=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); q=lambda a,b:100*(np.bincount(ii,a)[r].sum(1)/np.bincount(ii,b)[r].sum(1)-1); z=q(e,e0); S=(y>=6)|(x>=6)|(c>=6)
    def et(v): h=((v>=6)&(y>=6)).sum(); f=((v>=6)&(y<6)).sum(); m=((v<6)&(y>=6)).sum(); rr=(h+f)*(h+m)/len(y); return f'{(h-rr)/(h+f+m-rr):.3f} ({h}/{f})'
    print(f'{l:14s} n{len(y)} miss {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) sq {100*((e**2).mean()/(e0**2).mean()-1):+.1f}% big miss {100*(e[S].mean()/e0[S].mean()-1):+.1f}% (n{S.sum()}) skill6 {et(x)}->{et(c)} total {100*(x.sum()/y.sum()-1):+.0f}->{100*(c.sum()/y.sum()-1):+.0f}%',flush=True)
def winter():
    s=np.load('out/B_time.npy'); PP,TT=[],[]
    for m in MODELS:
        q={'icon':'dwd_icon','gem':'cmc_gem_gdps'}.get(m,m); z=np.load(f'fc/st_{q}.npz'); t0=z['t'];dt=int(z['dt'])//3600; E=z['E']; E=np.where(np.isfinite(E)&(E>-900),E,EL)
        if dt==1: j=np.searchsorted(t0,s); x,t=z['p'][:,j],z['c'][:,j]
        else: j=np.minimum(np.searchsorted(t0,s),len(t0)-1); k=np.maximum(j-1,0); f=((s-t0[k])/(dt*3600)).clip(0,1).astype('f4'); good=(t0[j]-s<dt*3600)&(t0[j]>=s); x=np.where(good,z['p'][:,j]/dt,np.nan); t=np.where(good,z['c'][:,k]*(1-f)+z['c'][:,j]*f,np.nan)
        PP.append(x.astype('f4')); TT.append((t+((E-EL)*.0065)[:,None]).astype('f4'))
    V=variants(np.stack(PP),np.stack(TT)); u=(d.day.values.astype('datetime64[s]').astype('int64')) ; return s,V
if __name__=='__main__':
    s,V=winter(); C=[np.concatenate([np.zeros(v.shape[:2]+(1,)),np.cumsum(np.nan_to_num(v),2)],2) for v in V]; F=np.concatenate([np.zeros(V[0].shape[:2]+(1,)),np.cumsum(np.isfinite(V[0]),2)],2)
    gg=pd.read_parquet('obs/ghcn.parquet'); gg=gg[(gg.ELEMENT=='SNOW')&gg.ID.isin(ix)]; ii=gg.ID.map(ix).values; hh=pd.to_numeric(gg.OBS_TIME,errors='coerce').fillna(700); hr2=(hh//100+(hh%100)/60).round(); u=((pd.to_datetime(gg.DATE.astype(str))+pd.to_timedelta(hr2+np.where(p.lon.values[ii]<-114.5,8,7),unit='h')-pd.Timedelta('24h')).values.astype('datetime64[s]').astype('int64')); yy=gg.DATA_VALUE.values/25.4
    j=np.searchsorted(s,u); ok=j+24<len(s); ok[ok]=(s[j[ok]]==u[ok])&(s[j[ok]+24]-s[j[ok]]==86400); a,j,y2,u2=ii[ok],j[ok],yy[ok],u[ok]; full=(F[:,a,j+24]-F[:,a,j]==24).T; X=[mix(np.where(full,(c[:,a,j+24]-c[:,a,j]).T,np.nan),W1) for c in C]; k=(full.sum(1)>=8)&(y2<=60)&(u2<4e9)
    w=u2<pd.Timestamp('2025-07-01').timestamp()
    for l,kk in(('24-25',k&w),('25-26',k&~w)):
        if l=='25-26' and 'check' not in sys.argv: continue
        for n in(1,2,3): rep(VN[n]+' '+l,y2[kk],X[0][kk],X[n][kk],u2[kk]//86400)
    if 'check' in sys.argv:
        days=pd.date_range('2026-09-25','2026-12-26'); d0=int(days[0].timestamp()); res={1:[],2:[]}
        for di,dd in enumerate(days):
            P_,T_=[],[]
            for m in MODELS:
                q=file(m,f'{dd:%Y%m%d}')
                if not q: P_.append(np.full((N,75),np.nan,'f4'));T_.append(P_[-1]); continue
                z=np.load(f'fc/{q}_{dd:%Y%m%d}.npz'); E=np.load(f'fc/cell_{q}.npz')['E']; E=np.where(np.isfinite(E)&(E>-900),E,EL); x,t=hourly(z['ph'],z['p'],z['th'],z['t'],75); P_.append(x); T_.append(t+((E-EL)*.0065)[:,None])
            v=variants(np.stack(P_),np.stack(T_))
            for L in(1,2):
                a0=d0+di*86400+(L-1)*86400; q=np.where((u>=a0)&(u<a0+86400)&(yy<=60))[0]; h=((u[q]-d0-di*86400)//3600).astype(int); g2=ii[q]; Z=[]
                for x in v: Z.append(mix(np.stack([x[:,g2,h+k] for k in range(24)]).sum(0).T,W1 if L==1 else W2))
                res[L].append(np.c_[yy[q],np.full(len(q),di),np.stack(Z,1)])
        for L in(1,2):
            z=np.concatenate(res[L]); z=z[np.isfinite(z).all(1)]
            for n in(1,2,3): rep(f'{VN[n]} fall day {L}',z[:,0],z[:,2],z[:,2+n],z[:,1])
