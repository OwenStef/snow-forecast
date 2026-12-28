import sys; sys.argv=sys.argv[:1]+sys.argv[1:]
from joint import *; from cons import rep as rp; from scipy.optimize import nnls; from scipy.spatial import cKDTree
B='/home/user/bt/'; P2=pd.read_csv(B+'points.csv'); o=pd.read_parquet(B+'obs/days.parquet'); st=((P2.src=='SNTL')&~P2.id.str.contains(':AK:')).values
o=o[st[o.i]&o.water.notna()&(o.start<'2025-07-01')]; t=np.load(B+'out/B_time.npy'); uu=o.start.values.astype('datetime64[s]').astype('int64'); j=np.searchsorted(t,uu); ok=j+24<len(t); ok[ok]=(t[j[ok]]==uu[ok])&(t[j[ok]+24]-t[j[ok]]==86400); o,j=o[ok],j[ok]; ii=o.i.values; Z=np.full((len(o),11),np.nan)
for q,m in enumerate(MODELS):
    c=np.load(B+f'out/B_{m}.npy',mmap_mode='r'); n=np.load(B+f'out/Bn_{m}.npy',mmap_mode='r'); print(m,c.shape,n.shape) if q==0 else None
    Z[:,q]=np.where(n[ii,j+24]-n[ii,j]==24,c[0][ii,j+24]-c[0][ii,j],np.nan)
yw=o.water.values; print(len(o),'water mean',yw.mean().round(2),'models',np.nanmean(Z,0).round(2))
near=cKDTree(np.c_[p.lat*69,p.lon*52]).query(np.c_[P2.lat*69,P2.lon*52])[1]; gg=pd.Series(d.grp.values,index=d.i).groupby(level=0).first().reindex(range(len(p))).fillna(0).astype(int).values; fo=pg[gg[near]][ii]
storm=(yw>=12.7)|(mix(Z,W1)>=12.7); wt=np.where(storm,5.,1.)
def fw(z):
    g=np.isfinite(Z).all(1)&z; X,y,w=Z[g],yw[g],np.sqrt(wt[g]); v,_=nnls(np.vstack([X*w[:,None],1e5*np.ones(11)]),np.r_[y*w,1e5]); return .5*v/v.sum()+.5*W1/W1.sum()
RI=R[k][:,:,2]; u=d.day.values.astype('datetime64[D]').astype(int); y=d.y.values; a=(d.win==0).values; c=np.zeros(len(y))
for q in range(5): te=a&(d.fold.values==q); c[te]=mix(RI[te],fw(fo!=q))
w=fw(np.ones(len(Z),bool)); print('V3',dict(zip([m[:8] for m in MODELS],(w*11).round(2)))); rp('V3 24-25',y[a],d.I.values[a],c[a],u[a])
