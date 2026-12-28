from stitch import *
if __name__=='__main__':
    m='ecmwf_ifs025'; p=pd.read_csv('points.csv'); meta=req(U+f'data/{m}/static/meta.json').json(); L,dt=meta['chunk_time_length'],meta['temporal_resolution_seconds']; Y,X,E=cells(m,p); NX=1440; V=['temperature_700hPa','temperature_500hPa','relative_humidity_700hPa','wind_u_component_700hPa','wind_v_component_700hPa']
    ch=sorted({c for a,b in SP for c in range(int(pd.Timestamp(a).timestamp()//(L*dt)),int(pd.Timestamp(b).timestamp()//(L*dt))+1)}); t0=time.time()
    with P(8) as ex: r={(v,c):z for v,c,z in ex.map(job,[(m,v,c,Y,X,L,NX) for v in V for c in ch])}
    N=np.full((len(p),L),np.nan,'f4'); np.savez('fc/up.npz',t=np.concatenate([np.arange(L)*dt+c*L*dt for c in ch]),**{v:np.concatenate([r[v,c] if r[v,c] is not None else N for c in ch],1) for v in V}); print('done',[k for k in r if r[k] is None],round(time.time()-t0))
