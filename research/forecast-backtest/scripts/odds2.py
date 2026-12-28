# builds one table of runs (inches of snow, site-centred) with what was measured
from lib import *
import glob,re,os
CA={m:np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS}; CB={m:np.load(f'out/B_{m}.npy',mmap_mode='r') for m in MODELS}; T=np.load('out/B_time.npy')
q1=np.where((p.src=='SNTL')&~p.id.str.contains(':AK:'))[0]; q2=np.where((p.g=='west-valley')&(p.src=='GHCN'))[0]
o=pd.read_parquet('obs/days.parquet'); o['start']=o.start.dt.round('h'); s=o[o.net=='SNTL']; Y1=s.set_index(['i','start']).swe/25.4*10; Y1=Y1[~Y1.index.duplicated()]
v=o[o.i.isin(q2)&o.known&o.snow.notna()].copy(); v=v[v.start.dt.hour.isin([12,13,14,15,16])]; v['day']=v.start.dt.floor('D'); Y2=v.set_index(['i','day']).snow; Y2=Y2[~Y2.index.duplicated()]
def ratio(D): # inches per mm of water: this day's average, else over the 5 days around, else 10 to 1 all snow is wrong, so the median of the place
    return D
rows=[]; EE=[]
for dr,q,kind in (('ens',q1,'pillow'),('ensv',q2,'inches')):
    a0=8 if kind=='pillow' else 14
    for f in sorted(glob.glob(dr+'/ec_*.npy')):
        d,L=re.findall(r'ec_(\d+)_(\d)',f)[0]; L=int(L); g=f'{dr}/gf_{d}_{L}.npy'
        if not os.path.exists(g): continue
        t=pd.Timestamp(d); a=a0+24*(L-1); col=1 if kind=='pillow' else 2; fac=10/25.4 if kind=='pillow' else 1
        if t>=pd.Timestamp('2026-09-25'):
            r=(t-pd.Timestamp('2026-09-25')).days; get=lambda b,e:np.stack([np.asarray(CA[m][r][:,q,e])-np.asarray(CA[m][r][:,q,b]) for m in MODELS],0); w=W1 if L==1 else W2 if L<=4 else EQ; hi=195; h=a
        else:
            j=np.searchsorted(T,(t+pd.Timedelta(hours=a)).timestamp()); get=lambda b,e:np.stack([np.asarray(CB[m][:,q,e])-np.asarray(CB[m][:,q,b]) for m in MODELS],0); w=EQ; hi=len(T)-1; h=int(j)
        D=mix(get(h,h+24).transpose(2,0,1),w); W=mix(get(max(0,h-48),min(hi,h+72)).transpose(2,0,1),EQ); R=np.where(D[:,0]>.3,D[:,col]/np.maximum(D[:,0],.3),np.where(W[:,0]>.3,W[:,col]/np.maximum(W[:,0],.3),np.nan))*fac
        E=np.concatenate([np.load(f),np.load(g)]).clip(0)*np.nan_to_num(R); tot=D[:,col]*fac; m=E.mean(0); k=np.where(m>.05,np.clip(tot/np.maximum(m,1e-6),.5,2.5),1) if t>=pd.Timestamp('2026-09-25') else np.ones(len(q)); E=E*k
        y=(Y1.reindex([(i,t+pd.Timedelta(hours=a)) for i in q]) if kind=='pillow' else Y2.reindex([(i,(t+pd.Timedelta(hours=a)).floor('D')) for i in q])).values; ok=np.isfinite(y)&np.isfinite(k)&(np.isfinite(R)|(m*0+W[:,0]<=.3))
        E=np.sort(E[:,ok],0); c=(np.arange(20)+.5)/20; Q=np.quantile(E,c,axis=0).T.astype('f4') # 20 evenly spaced runs stand for all of them
        raw=np.stack([(E>=x).mean(0) for x in (1,6,12)],1); rows.append(pd.DataFrame(dict(kind=kind,d=t,L=L,i=q[ok],y=y[ok],p1=raw[:,0],p6=raw[:,1],p12=raw[:,2],wet=(E>.05).mean(0)))); EE.append(Q)
z=pd.concat(rows,ignore_index=True); z.to_parquet('out/odds2.parquet'); np.save('out/odds2Q.npy',np.concatenate(EE)); print(len(z),z.groupby(['kind','L',z.d.dt.year*100+z.d.dt.month]).size().unstack().to_string())
