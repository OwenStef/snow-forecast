import sys; sys.path.insert(0,'/home/user/jw'); from run import *; import eccodes as ec
from collections import defaultdict
a=pd.read_csv('/home/user/bt/points.csv'); b=pd.read_csv('/home/user/jt/points.csv'); LAT=np.r_[a.lat,b.lat]; LON=np.r_[a.lon,b.lon]; NA=len(a)
def pick(raw): # nearest quarter degree point; returns value
    g=ec.codes_new_from_message(raw); v=ec.codes_get_values(g); ni=ec.codes_get(g,'Ni'); la=ec.codes_get(g,'latitudeOfFirstGridPointInDegrees'); lo=ec.codes_get(g,'longitudeOfFirstGridPointInDegrees'); assert ec.codes_get(g,'jScansPositively')==0 and abs(ec.codes_get(g,'iDirectionIncrementInDegrees')-.25)<1e-6; ec.codes_release(g)
    return v[np.round((la-LAT)/.25).astype(int)*ni+np.round(((LON-lo)%360)/.25).astype(int)%ni].astype('f4')
def gefs(a):
    d,h=a; u=f'https://noaa-gefs-pds.s3.amazonaws.com/gefs.{d}/00/atmos/pgrb2sp25/geavg.t00z.pgrb2s.0p25.f{h:03d}'; r=req(u+'.idx')
    if r.status_code==404: return 'g',d,h,None
    L=r.text.splitlines(); k=[i for i,l in enumerate(L) if f':APCP:surface:{h-6}-{h} hour acc' in l]
    if not k: return 'g',d,h,None
    s=int(L[k[0]].split(':')[1]); e=int(L[k[0]+1].split(':')[1])-1 if k[0]+1<len(L) else ''; return 'g',d,h,pick(req(u,headers={'Range':f'bytes={s}-{e}'}).content)
def ecm(a):
    d,h=a; q=f'c/{d}_{h}.npy'
    if os.path.exists(q): return 'e',d,h,(np.load(q),0)
    u=f'https://storage.googleapis.com/ecmwf-open-data/{d}/00z/ifs/0p25/enfo/{d}000000-{h}h-enfo-ef'; r=req(u+'.index')
    if r.status_code==404: return 'e',d,h,None
    o=[]
    for l in r.text.splitlines():
        if '"tp"' not in l: continue
        j=json.loads(l)
        if j['param']!='tp' or int(j.get('number',0))>15: continue
        o.append(pick(req(u+'.grib2',headers={'Range':f"bytes={j['_offset']}-{j['_offset']+j['_length']-1}"}).content)*1000)
    if not o: return 'e',d,h,None
    np.save(q,np.mean(o,0)); return 'e',d,h,(np.mean(o,0),len(o))
if __name__=='__main__':
    D=[f'{d:%Y%m%d}' for d in (pd.date_range('2026-09-25','2026-12-23') if len(sys.argv)<2 else [pd.Timestamp('2026-11-20')])]; t=time.time()
    with P(8) as ex:
        G=list(ex.map(gefs,[(d,h) for d in D for h in range(78,181,6)],chunksize=4)); print('gefs',len(G),'missing',sum(x[3] is None for x in G),round(time.time()-t),flush=True)
        E=list(ex.map(ecm,[(d,h) for d in D for h in(78,102,126,150,174)])); print('ecmwf',len(E),'missing',sum(x[3] is None for x in E),{x[3][1] for x in E if x[3]},round(time.time()-t))
    import pickle; pickle.dump((G,E),open('ens.pkl' if len(sys.argv)<2 else 't.pkl','wb'))
