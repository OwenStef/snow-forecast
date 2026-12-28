import numpy as np,pandas as pd,sys
from build import MODELS
SH=pd.read_csv('out/shift.csv').set_index('i')['k'] if len(sys.argv)<2 else None
o=pd.read_parquet('obs/days.parquet'); o=o[o.start>='2026-09-25'].copy()
if SH is not None:
    u=~o.known; o=o[o.known|o.i.isin(SH.index)]; u=~o.known; o.loc[u,'start']+=pd.to_timedelta(o.i[u].map(SH),unit='h')
o['start']=o.start.dt.round('h'); o=o.reset_index(drop=True); t0=pd.Timestamp('2026-09-25'); hs=((o.start-t0)/pd.Timedelta(hours=1)).astype(int).values; i=o.i.values
R=np.full((len(o),7,len(MODELS),3),np.nan,'f4')
for m,n in enumerate(MODELS):
    c=np.load(f'out/A_{n}.npy',mmap_mode='r'); c=np.asarray(c)
    for L in range(7):
        r=(hs-6)//24-L; h=hs-r*24; ok=(r>=0)&(r<93)&(h+24<=195); R[ok,L,m]=(c[r[ok],:,i[ok],h[ok]+24]-c[r[ok],:,i[ok],h[ok]])
    print(n,[round(float(np.isfinite(R[:,L,m,0]).mean()),2) for L in range(7)],[round(float(np.nanmean(R[:,L,m,0])),2) for L in range(7)],flush=True)
np.save('out/RA.npy',R); o.to_parquet('out/oA.parquet'); print(R.shape, o.water.mean())
