# France and Catalan Pyrenees: today's rule (equal average of the 9 global models) against measured new snow, plus held-out tests
import numpy as np,pandas as pd,os,pickle,warnings;warnings.filterwarnings('ignore')
P=pd.read_pickle('P.pkl');G=pickle.load(open('G.pkl','rb'));ix={i:n for n,i in enumerate(P.id)};LE=P.elev.values
M=['ecmwf_ifs025','ecmwf_aifs025_single','ncep_gfs013','dwd_icon','cmc_gem_gdps_15km','ukmo_global_deterministic_10km','meteofrance_arpege_world025','jma_gsm','cma_grapes_global'];X2=['meteofrance_arpege_europe','meteofrance_arome_france_hd'];ALL=M+X2
days=pd.date_range('2026-11-01','2026-12-26');NH=120;C={}
f=pd.read_pickle('fr.pkl');c=pd.read_pickle('cat.pkl')
O=pd.concat([pd.DataFrame(dict(id='F'+f.geo_id_wigos,d=f.d,v=f.ssfrai*100,raw=f.ssfrai*100)),pd.DataFrame(dict(id='C'+c.codi_estacio,d=c.d,v=c.v.clip(lower=0),raw=c.v))])
O['k']=O.id.map(ix);O=O[O.k.notna()&(O.d>=days[0])&(O.d<=days[-1])].copy();O['k']=O.k.astype(int);O['part']=P.part.values[O.k];O['di']=(O.d-days[0]).dt.days
for m in ALL:
    a=np.full((len(days),len(P),NH+1),np.nan,np.float32)
    for d,dd in enumerate(days):
        ds=str(dd)[:10];mm='dwd_icon_global_native' if m=='dwd_icon' and ds>'2026-11-30' else m;fn=[f'fc/{mm}_{ds}_{v}.npz' for v in('precipitation','temperature_2m')]
        if not all(map(os.path.exists,fn)):continue
        z=np.load(fn[0]);q=np.load(fn[1]);t,v=z['t'],z['v'];r0=int(dd.timestamp());st=np.r_[r0 if t[0]>r0 else r0-3600,t[:-1]];H=r0+np.arange(NH)*3600;i=np.searchsorted(t,H+3600);ok=i<len(t);j=np.minimum(i,len(t)-1);ok&=st[j]<=H;hp=v[:,j]*np.where(ok,3600/(t[j]-st[j]),np.nan)
        tt,T=q['t'],q['v'];b=np.clip(np.searchsorted(tt,H+3600),1,len(tt)-1);w=np.clip((H+3600-tt[b-1])/(tt[b]-tt[b-1]),0,1);hT=T[:,b-1]*(1-w)+T[:,b]*w+(G[mm][2]-LE)[:,None]*.0065
        a[d]=np.c_[np.zeros(len(P)),np.cumsum(hp/10*np.clip((2.5-hT)/2,0,1)*np.clip(10-.55*hT,8,18),1)]
    C[m]=a
def fc(m,o,sh,l):
    s=o.di.values*24+sh-(l-1)*24;r=np.floor_divide(s,24);h=(s-r*24+(l-1)*24).astype(int);ok=(r>=0)&(r<len(days))&(h+24<=NH);r=np.where(ok,r,0);h=np.where(ok,h,0);x=C[m];return np.where(ok,x[r,o.k.values,h+24]-x[r,o.k.values,h],np.nan)
def nm(X,w):  # weighted mean of the models that are there
    w=np.asarray(w,float)[:,None]*np.isfinite(X);return np.nansum(np.nan_to_num(X)*w,0)/w.sum(0)
if __name__=='__main__':
    rng=np.random.default_rng(0)
    for name,p,sh0 in(('France',('alps','pyr'),-16),('French Alps',('alps',),-16),('French Pyrenees',('pyr',),-16),('Catalan Pyrenees',('cat',),0)):
        o=O[O.part.isin(p)].reset_index(drop=True);y=o.v.values
        co={}
        for sh in range(-24,13,4):
            e=np.nanmean([fc(m,o,sh,1) for m in M],0);g=np.isfinite(e);co[sh]=round(np.corrcoef(e[g],y[g])[0,1],2)
        print('\n##',name,'stations',o.k.nunique(),'rows',len(o),'days with >=5 cm somewhere',o[o.v>=5].d.nunique(),'cm',y.sum(),'lag r',co)
        for l in(1,2,3,4):
            F=np.array([fc(m,o,sh0,l) for m in ALL]);g=(np.isfinite(F[:9]).sum(0)>=7);F=F[:,g];yy=y[g];di=o.di.values[g];eq=nm(F[:9],np.ones(9));el=LE[o.k.values[g]];wk=di//7;W=np.unique(wk)
            s=lambda v,q=slice(None):f'{np.nansum(v[q])/yy[q].sum():.2f}/{np.nansum(abs(v-yy)[q])/yy[q].sum():.2f}';hi=el>=1800;big=yy>=20
            print(f' day {l} n {len(yy)} big {big.sum()} AVG {s(eq)} >=1800m {s(eq,hi)} below {s(eq,~hi)} | >=20cm {s(eq,big)} fc>=20: n {(eq>=20).sum()} fc/obs {eq[eq>=20].sum()/max(yy[eq>=20].sum(),1):.2f}')
            print('   ',*[f'{m[:4]}{m[-6:]} {s(np.where(np.isfinite(x),x,np.nan),np.isfinite(x))}' for m,x in zip(ALL,F) if np.isfinite(x).mean()>.6])
            K={k:np.zeros(len(yy)) for k in('scale','wts','best4','arpEU','arome1','arome3','aromeOnly','aromeTuned')}
            ar=np.isfinite(F[10]).mean()>.6;ae=np.isfinite(F[9]).mean()>.6
            sw=np.ones(11);sw[6]=0;sw[10]=0;K['arpEU'][:]=nm(F,sw) if ae else np.nan
            for k,w in(('arome1',1),('arome3',3),('aromeOnly',1e6)):v=np.ones(11);v[9]=0;v[10]=w;K[k][:]=nm(F,v) if ar else np.nan
            A=F[:9]
            for w in W:
                te=wk==w;tr=(di<w*7-1)|(di>w*7+7);b=yy[tr];cc=np.linspace(.5,2,61);K['scale'][te]=eq[te]*cc[np.argmin([abs(eq[tr]*a-b).sum() for a in cc])]
                er=np.array([(lambda q:abs(x[tr][q]*b[q].sum()/max(x[tr][q].sum(),.1)-b[q]).sum()/b[q].sum())(np.isfinite(x[tr])) for x in A]);K['wts'][te]=nm(A[:,te],er**-3.);t=np.zeros(9);t[np.argsort(er)[:4]]=1;K['best4'][te]=nm(A[:,te],t)
                if ar:
                    ws=[0,.5,1,2,3,5,9,30];z=[abs(nm(F[:,tr],np.r_[np.ones(9),0,a])-b).sum() for a in ws];K['aromeTuned'][te]=nm(F[:,te],np.r_[np.ones(9),0,ws[int(np.argmin(z))]])
            E=lambda v:np.array([abs(v-yy)[wk==w].sum() for w in W]);e0=E(eq)
            for k,v in K.items():
                if not np.isfinite(v).all():continue
                e1=E(v);i=rng.integers(0,len(W),(2000,len(W)));d=(e1[i].sum(1)/e0[i].sum(1)-1)*100
                print(f'      {k:10s} miss {100*(e1.sum()/e0.sum()-1):+.1f}% [{np.quantile(d,.025):+.0f},{np.quantile(d,.975):+.0f}] total {v.sum()/yy.sum():.2f} big {100*(abs(v-yy)[big].sum()/max(abs(eq-yy)[big].sum(),1e-9)-1):+.0f}% weeks better {(e1<e0).sum()}/{len(W)}')
