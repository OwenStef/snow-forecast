from slr4 import *; from lib import W2; from cons import rep as rp
AA=np.stack([np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS],2) # day,kind,model,station,hour
f=pd.read_parquet('out/rf.parquet'); f=f[(f.n==1)&f.L.isin([1,2])].reset_index(drop=True); d0=int(pd.Timestamp('2026-09-25').timestamp()); r=((f.u-d0)//86400-(f.L-1)).values; h=((f.u-d0)%86400//3600+24*(f.L-1)).values; q=np.load('fc/upf.npz'); hr=q['hr']; i=f.i.values
k=r<80; f,r,h,i=f[k].reset_index(drop=True),r[k],h[k],i[k]
def kind(n): return AA[r,n,:,i,h+24]-AA[r,n,:,i,h]
wt=np.where(f.L.values[:,None]==1,W1,W2); mx=lambda R:(np.where(np.isfinite(R),R,0)*wt).sum(1)/(np.isfinite(R)*wt).sum(1)
f['W'],f['S'],I2=mx(kind(0))/25.4,mx(kind(1))/25.4,mx(kind(2)); assert np.nanmax(abs(I2-f.I))<.01; f['r0']=np.where(f.S>.002,f.I/np.maximum(f.S,1e-6),12.).clip(8,18); f['z']=(p.elev.values[i]-2100)/600; f['fold']=pg[pd.Series(d.grp.values,index=d.i).groupby(level=0).first().reindex(range(len(p))).fillna(0).astype(int).values[i]]
Q={}
ks=[f'{x:%Y%m%d}' for x in pd.date_range('2026-09-25','2026-12-13')]; load=lambda v:np.stack([q[x+v] for x in ks])
UU=dict(t7=load('temperature_700hPa'),t5=load('temperature_500hPa'),rh=load('relative_humidity_700hPa')); UU['ws']=np.hypot(load('wind_u_component_700hPa'),load('wind_v_component_700hPa')); wE=AA[:,0,MODELS.index('ecmwf_ifs025')]; N_={n:0 for n in UU}; Ws=0
for s in range(1,9):
    a_=h+3*s; b0=np.minimum(np.ceil(a_/3).astype(int),25); w=wE[r,i,a_]-wE[r,i,a_-3]; w=np.nan_to_num(w)+.01; Ws=Ws+w
    for n in UU: N_[n]=N_[n]+w*UU[n][r,i,b0]
for n in UU: f[n]=N_[n]/Ws
f['lws']=np.log(f.ws+1); f=f[f.t7.notna()&f.I.notna()].reset_index(drop=True)
for n,s in(('R1',False),('R4',True)):
    c=app(f,s); print('nan',np.isnan(c).sum(),f.y.isna().sum()); c=np.where(np.isnan(c),f.I,c)
    for l,z in(('fall day 1',f.L==1),('fall day 2',f.L==2),('both',f.L>0)): z=z.values; rp(n+' '+l,f.y.values[z],f.I.values[z],c[z],f.u.values[z]//86400)
