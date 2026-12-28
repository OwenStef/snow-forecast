from lib import *
d=pd.read_parquet('obs/days.parquet'); s=np.load('out/B_time.npy'); d=d[(d.start>='2024-11-01')&(d.start<'2026-05-01')]; u=d.start.astype('datetime64[s]').astype('int64').values; j=np.searchsorted(s,u); ok=(j+24<len(s)); ok[ok]=(s[j[ok]]==u[ok])&(s[j[ok]+24]-s[j[ok]]==86400); d=d[ok].reset_index(drop=True); j=j[ok]; i=d.i.values
R=np.full((len(d),11,2),np.nan,'f4')
for k,m in enumerate(MODELS):
    c=np.load(f'out/B_{m}.npy',mmap_mode='r'); n=np.load(f'out/Bn_{m}.npy',mmap_mode='r'); full=(n[i,j+24]-n[i,j])==24
    for q in(0,1): a=c[q]; R[:,k,q]=np.where(full,np.asarray(a[i,j+24])-np.asarray(a[i,j]),np.nan)
d['fw'],d['fs']=mix(R[:,:,0],W1),mix(R[:,:,1],W1); d['nm']=np.isfinite(R[:,:,0]).sum(1); np.save('out/RBs.npy',R); d.to_parquet('out/sb.parquet')
for a in(0,1,-1): pass
print(len(d),d.nm.value_counts().to_dict()); print(d[['water','fw','swe','fs']].corr().round(3)); print(d[['water','fw','swe','fs']].mean())
