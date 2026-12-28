import nbm; from nbm import *
def g1(a):
    t,h,Y,X=a; u=f'{B}blend.{t:%Y%m%d}/{t:%H}/core/blend.t{t:%H}z.core.f{h:03d}.co.grib2'; r=req(u+'.idx')
    if r.status_code==404: return t,h,None
    L=r.text.splitlines(); k=[i for i,l in enumerate(L) if l.endswith(f':ASNOW:surface:{h-1}-{h} hour acc fcst:')]
    if not k: return t,h,None
    k=k[0]; s=int(L[k].split(':')[1]); e=int(L[k+1].split(':')[1])-1; g=ec.codes_new_from_message(req(u,headers={'Range':f'bytes={s}-{e}'}).content); v=ec.codes_get_values(g).reshape(ec.codes_get(g,'Ny'),ec.codes_get(g,'Nx')); v[1::2]=v[1::2,::-1] if ec.codes_get(g,'alternativeRowScanning') else v[1::2]; ec.codes_release(g); return t,h,(v[Y,X]*100).astype('f4')
def get(a,b):
    p=pd.read_csv('points.csv'); Y,X,E=cells('ncep_nbm_conus',p); J=[(t,h,Y,X) for t in pd.date_range(a,b,freq='6h',inclusive='left') for h in range(1,7)]
    with P(12) as ex: R=list(ex.map(g1,J,chunksize=4))
    print('missing',sum(r is None for *_,r in R),len(R)); return np.array([int((t+pd.Timedelta(hours=h)).timestamp()) for t,h,_ in R]),np.stack([np.full(len(p),np.nan,'f4') if r is None else r for *_,r in R])
if __name__=='__main__':
    T,V=get('2025-02-14','2025-02-15'); z=np.load('../jt/fc/nbs.npz'); x=z['s'][:,np.searchsorted(z['t'],T)].T; print('means cm/h',V.mean(),x.mean(),np.corrcoef(V.ravel(),x.ravel())[0,1])
    T,V=get('2024-01-30','2024-05-03'); np.savez('fc/nbs.npz',t=T,s=V.T)
