# joined first hours of every run, two past winters: python3 stitch.py MODEL
import sys; sys.path.insert(0,'/home/user/jt')
from run import *
from grids import cells
SP=[('2024-10-28','2025-05-03'),('2025-10-28','2026-05-03')]
def job(a):
    m,v,c,Y,X,L,NX=a; p=f'data/{m}/{v}/chunk_{c}.om'; out=np.full((len(Y),L),np.nan,'f4')
    for k in range(3):
        try: f=omfiles.OmFileReader.from_fsspec(FS(),p); break
        except FileNotFoundError: return v,c,None
        except Exception as e: err=e
    else: print(m,v,c,repr(err)[:100]); return v,c,None
    flat=len(f.shape)==2; cs=f.chunks[-2]; J=(Y*NX+X) if flat else X; nx=f.shape[-2]; T=f.shape[-1]; key={}
    for i in np.where(Y>=0)[0]: key.setdefault((0 if flat else int(Y[i]),int(J[i])//cs),[]).append(i)
    for (y,q),l in sorted(key.items()):
        ix=(slice(q*cs,min(nx,(q+1)*cs)),slice(0,T)); z=np.asarray(f.read_array(ix if flat else (slice(y,y+1),)+ix)).reshape(-1,T)
        for i in l: out[i,:T]=z[J[i]-q*cs]
    return v,c,out
if __name__=='__main__':
    m=sys.argv[1]; p=pd.read_csv('points.csv'); meta=req(U+f'data/{m}/static/meta.json').json(); L,dt=meta['chunk_time_length'],meta['temporal_resolution_seconds']; Y,X,E=cells(m,p); NX=omfiles.OmFileReader.from_path(f'raw/{m}_HSURF.om').shape[1]; t0=time.time()
    ch=sorted({c for a,b in SP for c in range(int(pd.Timestamp(a).timestamp()//(L*dt)),int(pd.Timestamp(b).timestamp()//(L*dt))+1)}); V=('precipitation','temperature_2m')
    with P(6) as ex: r={(v,c):z for v,c,z in ex.map(job,[(m,v,c,Y,X,L,NX) for v in V for c in ch])}
    N=np.full((len(p),L),np.nan,'f4'); t=np.concatenate([np.arange(L)*dt+c*L*dt for c in ch]); g=[np.concatenate([r[v,c] if r[v,c] is not None else N for c in ch],1) for v in V]
    k=np.zeros(len(t),bool)
    for a,b in SP: k|=(t>=pd.Timestamp(a).timestamp())&(t<pd.Timestamp(b).timestamp())
    np.savez(f'fc/st_{m}.npz',t=t[k],dt=dt,p=g[0][:,k],c=g[1][:,k],E=E); print(m,'joined done dt',dt,'missing',[x for x in r if r[x] is None],'finite',round(float(np.isfinite(g[0][Y>=0][:,k]).mean()),3),round(time.time()-t0),'s',flush=True)
