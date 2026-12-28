import warnings; warnings.filterwarnings('ignore')
from lib import *
import json
d=pd.read_parquet('obs/ghcnh.parquet',columns=['id','DATE','precipitation','precipitation_Report_Type']); d['v']=pd.to_numeric(d.precipitation,errors='coerce'); d=d[d.v.notna()]; ix={a:i for i,a in enumerate(p.id) if p.src[i]=='HH'}; d['i']=d.id.map(ix); d['h']=((pd.to_datetime(d.DATE)-pd.Timestamp('2026-09-25'))/pd.Timedelta(hours=1)).round().astype(int); d=d[(d.h>30)&(d.h<93*24)&d.i.notna()]; d['cc']=d.id.str[:2]; d['i']=d.i.astype(int)
C={m:np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS}; h=d.h.values; i=d.i.values; D=(h-7)//24; T=json.load(open('out/tune.json')); out=[]
F={}
for L in range(4):
    r=D-L; ok=r>=0; e=h-r*24; F[L]=np.full((len(d),11),np.nan,'f4')
    for k,m in enumerate(MODELS): c=C[m]; F[L][ok,k]=np.asarray(c[r[ok],0,i[ok],e[ok]])-np.asarray(c[r[ok],0,i[ok],e[ok]-1])
key=pd.factorize(pd.Series(i).astype(str)+'_'+pd.Series(D).astype(str))[0]; n=np.bincount(key); first=np.unique(key,return_index=True)[1]; y=np.bincount(key,d.v.values); cc=d.cc.values[first]; day=D[first]; st=i[first]; hold=day>=58
S=lambda x:np.bincount(key,x)
for c in ('SZ','AU','NO','JA','SP','IT','SW','FR'):
    base=(cc==c)&(n>=12)
    if base.sum()<200: print(c,'too few',base.sum()); continue
    e=np.stack([S(F[0][:,k]) for k in range(11)],1); q=mix(e,EQ); m=base&np.isfinite(q); print(c,'station days',m.sum(),'stations',len(np.unique(st[m])),'match r',round(np.corrcoef(q[m],y[m])[0,1],2),'bias',round((q[m].sum()/y[m].sum()-1)*100))
    if np.corrcoef(q[m],y[m])[0,1]<.6: continue
    reg={'SZ':'alps','AU':'alps','NO':'scandinavia','JA':'japan','SP':'spain'}.get(c)
    for L in range(4):
        e=np.stack([S(F[L][:,k]) for k in range(11)],1); q=mix(e,EQ)
        for nm,w in (('western',W1 if L==0 else W2),('fitted',np.array(T[reg]['1' if L==0 else '2']['w']['fitted'][0]) if reg else None)):
            if w is None: continue
            m=base&hold&np.isfinite(q); out.append(dict(cc=c,lead=L+1,w=nm,r=round(np.corrcoef(q[m],y[m])[0,1],2),**compare(mix(e,w)[m],q[m],y[m],day[m])))
pd.set_option('display.width',250); print(pd.DataFrame(out).drop(columns=['stormbias_old','stormbias_new']).to_string())
