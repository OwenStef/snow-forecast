import sys; from run import *; from grids import cells; import eccodes as ec
B='https://noaa-nbm-grib2-pds.s3.amazonaws.com/'
def grab(a):
    t,h,Y,X=a; u=f'{B}blend.{t:%Y%m%d}/{t:%H}/core/blend.t{t:%H}z.core.f{h:03d}.co.grib2'; r=req(u+'.idx')
    if r.status_code==404: return t,h,None
    L=r.text.splitlines(); o=[]
    for want in(f':APCP:surface:{h-1}-{h} hour acc fcst:',f':TMP:2 m above ground:{h} hour fcst:'):
        k=[i for i,l in enumerate(L) if l.endswith(want)]
        if not k: return t,h,None
        k=k[0]; s=int(L[k].split(':')[1]); e=int(L[k+1].split(':')[1])-1; g=ec.codes_new_from_message(req(u,headers={'Range':f'bytes={s}-{e}'}).content)
        assert ec.codes_get(g,'jScansPositively')==1 and ec.codes_get(g,'iScansNegatively')==0; alt=ec.codes_get(g,'alternativeRowScanning'); v=ec.codes_get_values(g).reshape(ec.codes_get(g,'Ny'),ec.codes_get(g,'Nx')); v[1::2]=v[1::2,::-1] if alt else v[1::2]; o.append(v[Y,X]); ec.codes_release(g)
    return t,h,np.stack(o).astype('f4')
def get(a,b):
    p=pd.read_csv('points.csv'); Y,X,E=cells('ncep_nbm_conus',p); J=[(t,h,Y,X) for t in pd.date_range(a,b,freq='6h',inclusive='left') for h in range(1,7)]
    with P(12) as ex: R=list(ex.map(grab,J,chunksize=4))
    T=[int((t+pd.Timedelta(hours=h)).timestamp()) for t,h,_ in R]; N=np.full((2,len(p)),np.nan,'f4'); V=np.stack([N if r is None else r for _,_,r in R]); V[:,1]-=273.15; print(a,b,'missing',sum(r is None for *_,r in R),len(R)); return np.array(T),V,E
if __name__=='__main__':
    t0=time.time(); a,b=sys.argv[1:3]; T,V,E=get(a,b); print(round(time.time()-t0),'s')
    if len(sys.argv)>3:
        z=np.load('../jt/fc/st_ncep_nbm_conus.npz'); j=np.searchsorted(z['t'],T); x,c=z['p'][:,j].T,z['c'][:,j].T; print('rain mean',V[:,0].mean(),x.mean(),'corr',np.corrcoef(V[:,0].ravel(),x.ravel())[0,1],'temp diff',np.nanmean(V[:,1]-c),np.nanmean(abs(V[:,1]-c)))
    else: np.savez('fc/st_ncep_nbm_conus.npz',t=T,dt=3600,p=V[:,0].T,c=V[:,1].T,E=E)
