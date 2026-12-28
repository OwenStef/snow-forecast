import sys; sys.argv=['x']; from stitch import *
def fj(a):
    d,Y,X=a
    for back in(0,6,12):
        run=pd.Timestamp(d)-pd.Timedelta(hours=back); base=f'data_run/ncep_nbm_conus/{run:%Y/%m/%d/%H%M}Z/'
        try:
            f=omfiles.OmFileReader.from_fsspec(FS(),base+'snowfall.om'); hr=np.r_[1:37,42:265:6]
            if f.shape[2]!=len(hr): return d,back,None,str(f.shape)
            T=int((hr<=90).sum()); cs=f.chunks[1]; nx=f.shape[1]; o=np.full((len(Y),T),np.nan,'f4'); key={}
            for i in range(len(Y)): key.setdefault((int(Y[i]),int(X[i])//cs),[]).append(i)
            for (y,c),l in key.items():
                z=np.asarray(f.read_array((slice(y,y+1),slice(c*cs,min(nx,(c+1)*cs)),slice(0,T)))).reshape(-1,T)
                for i in l: o[i]=z[X[i]-c*cs]
            return d,back,o,hr[:T]-back
        except FileNotFoundError: pass
        except Exception as e: return d,back,None,repr(e)[:80]
    return d,None,None,'none'
if __name__=='__main__':
    m='ncep_nbm_conus'; p=pd.read_csv('points.csv'); Y,X,E=cells(m,p); assert (Y>=0).all(); L=req(U+f'data/{m}/static/meta.json').json()['chunk_time_length']; ch=sorted({c for a,b in SP for c in range(int(pd.Timestamp(a).timestamp()//(L*3600)),int(pd.Timestamp(b).timestamp()//(L*3600))+1)})
    with P(8) as ex: r={c:z for _,c,z in ex.map(job,[(m,'snowfall',c,Y,X,L,2345) for c in ch])}
    N=np.full((len(p),L),np.nan,'f4'); np.savez('fc/nbs.npz',t=np.concatenate([np.arange(L)*3600+c*L*3600 for c in ch]),s=np.concatenate([r[c] if r[c] is not None else N for c in ch],1)); print('missing',[c for c in ch if r[c] is None])
    D=[f'{d:%Y%m%d}' for d in pd.date_range('2026-09-25','2026-12-26')]
    with P(8) as ex: R=list(ex.map(fj,[(d,Y,X) for d in D]))
    print('fall bad',[(a[0],a[3]) for a in R if a[2] is None][:9],'late',[a[0] for a in R if a[1]]); H=[a[3] for a in R if a[2] is not None][0]; print(H)
    import pickle; pickle.dump({a[0]:(a[3],a[2]) for a in R if a[2] is not None},open('fc/nbsf.pkl','wb'))
