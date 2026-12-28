from run import *
VS=['temperature_700hPa','temperature_500hPa','relative_humidity_700hPa','wind_u_component_700hPa','wind_v_component_700hPa']
def jb(a):
    d,v,Y,X=a; run=pd.Timestamp(d); base=f'data_run/ecmwf_ifs025/{run:%Y/%m/%d/%H%M}Z/'
    try:
        vt=pd.to_datetime(json.loads(req(U+base+'meta.json').content)['valid_times']).tz_localize(None); hr=((vt-run).total_seconds()/3600).values.astype(int); f=omfiles.OmFileReader.from_fsspec(FS(),base+v+'.om'); assert f.shape[2]==len(hr),(f.shape,len(hr)); T=int((hr<=75).sum()); cs=f.chunks[1]; nx=f.shape[1]; o=np.full((len(Y),T),np.nan,'f4'); key={}
        for i in range(len(Y)): key.setdefault((int(Y[i]),int(X[i])//cs),[]).append(i)
        for (y,c),l in key.items():
            z=np.asarray(f.read_array((slice(y,y+1),slice(c*cs,min(nx,(c+1)*cs)),slice(0,T)))).reshape(-1,T)
            for i in l: o[i]=z[X[i]-c*cs]
        return d,v,o,hr[:T]
    except Exception as e: return d,v,None,repr(e)[:80]
if __name__=='__main__':
    p=pd.read_csv('points.csv'); Y,X,E=cells('ecmwf_ifs025',p); D=[f'{d:%Y%m%d}' for d in pd.date_range('2026-09-25','2026-12-13')]; t=time.time()
    with P(10) as ex: R=list(ex.map(jb,[(d,v,Y,X) for d in D for v in VS]))
    bad=[(r[0],r[1],r[3]) for r in R if r[2] is None]; print(len(R),'bad',bad[:3],len(bad),round(time.time()-t)); ok=[r for r in R if r[2] is not None]; print({tuple(r[3]) for r in ok}); np.savez('fc/upf.npz',**{r[0]+r[1]:r[2] for r in ok},hr=ok[0][3])
