from lib import *
import glob,re,os
q=np.where((p.src=='SNTL')&~p.id.str.contains(':AK:'))[0]; C={m:np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS}; o=pd.read_parquet('obs/days.parquet'); o=o[(o.net=='SNTL')&(o.start>='2026-10-01')]; o['start']=o.start.dt.round('h'); Y=o.set_index(['i','start'])[['swe','water']]; Y=Y[~Y.index.duplicated()]; rows=[]
for f in sorted(glob.glob('ens/ec_*.npy')):
    d,L=re.findall(r'ec_(\d+)_(\d)',f)[0]; L=int(L); g=f'ens/gf_{d}_{L}.npy'
    if not os.path.exists(g): continue
    r=(pd.Timestamp(d)-pd.Timestamp('2026-09-25')).days; a=8+24*(L-1); D=np.stack([np.asarray(C[m][r][:2,q,a+24])-np.asarray(C[m][r][:2,q,a]) for m in MODELS],0); w=(W1 if L==1 else W2 if L<=4 else EQ) # models x (water,snow water) x stations
    tot=mix(D.transpose(2,0,1),w); share=np.where(tot[:,0]>.05,tot[:,1]/np.maximum(tot[:,0],.05),0).clip(0,1); E=np.concatenate([np.load(f),np.load(g)]).clip(0); E=E*share; k=np.where(E.mean(0)>.13,(tot[:,1]/np.maximum(E.mean(0),1e-6)).clip(.5,2.5),1)
    y=Y.reindex([(i,pd.Timestamp(d)+pd.Timedelta(hours=a)) for i in q]).swe.values
    for t in (.1,.6,1.2): rows.append(pd.DataFrame(dict(d=d,L=L,t=t,raw=(E>=t*25.4).mean(0),p=(E*k>=t*25.4).mean(0),app=(tot[:,1]>=t*25.4)*1.,y=(y>=t*25.4-.01)*1.,ok=np.isfinite(y)&np.isfinite(k))))
z=pd.concat(rows); z=z[z.ok]; print(z.d.nunique(),'forecast days'); pd.set_option('display.width',200)
for (L,t),x in z.groupby(['L','t']):
    c=x.y.mean(); b=lambda v:((v-x.y)**2).mean(); s=pd.cut(x.p,[-1,.05,.2,.4,.6,.8,.95,1.01]); r=x.groupby(s,observed=True).agg(said=('p','mean'),was=('y','mean'),n=('y','size'),days=('d','nunique')).round(2); print(f'\nday {L}, at least {t} in of snow water: happened {c:.3f}; skill v always saying the average: odds {1-b(x.p)/b(c):.2f}, without the scaling {1-b(x.raw)/b(c):.2f}, yes/no from the average {1-b(x.app)/b(c):.2f}'); print(r.T.to_string())
z.to_parquet('out/odds.parquet')
