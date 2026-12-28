import sys,os,pickle,numpy as np,pandas as pd,time,threading
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
from omr import *; from omr import _s
P=pd.read_pickle('P.pkl');G=pickle.load(open('G.pkl','rb')); BS=1<<18
class Blk(FS):
    def cat_file(s,path=None,start=None,end=None,**k):
        if not hasattr(s,'bl'): s.bl={}
        if start<0: start+=s.size(path); end=s.size(path) if end in(None,0) else end
        o=b''
        for i in range(start//BS,(end-1)//BS+1):
            if i not in s.bl:
                r=_s.get(B+path,headers={'Range':f'bytes={i*BS}-{(i+1)*BS-1}'},timeout=60); r.raise_for_status(); s.bl[i]=r.content
            o+=s.bl[i]
        k=start//BS*BS; return o[start-k:end-k]
def one(a):
    m,day,var,kind=a; f=f'fc/{m}_{day}_{var}.npz'
    if os.path.exists(f): return 0
    y,mo,d=day.split('-'); fs=Blk(skip_instance_cache=True)
    try: r=omfiles.OmFileReader.from_fsspec(fs,f'data_run/{m}/{y}/{mo}/{d}/0000Z/{var}.om')
    except Exception as e: return f'{m} {day} {var} {str(e)[:60]}'
    tm=r.get_child_by_name('time').read_array(...)
    Y,X,_=G[m]; idx=np.where((P.kind==kind).values&(Y>=0))[0]; o=np.full((len(P),r.shape[-1]),np.nan,np.float32)
    try:
        for k in idx[np.lexsort((X[idx],Y[idx]))]: o[k]=r[(int(Y[k]),int(X[k]),slice(None))]
    except Exception as e: return f'{m} {day} {var} read {str(e)[:80]}'
    np.savez_compressed(f+'.tmp.npz',v=o[P.kind==kind],t=tm); os.rename(f+'.tmp.npz',f); return 0
def w(ts):
    with ThreadPoolExecutor(10) as e: return [x for x in e.map(one,ts) if x]
if __name__=='__main__':
    days=[str(d)[:10] for d in pd.date_range(os.environ['START'],os.environ['END'],freq=os.environ.get('F','D'))]
    vs=sys.argv[1].split(','); kind=sys.argv[2]; T=[]
    for m in (sys.argv[3].split(',') if len(sys.argv)>3 else G):
        for d in days:
            if m=='dwd_icon' and d>'2026-11-30': continue
            if m=='dwd_icon_global_native' and d<='2026-11-30': continue
            for v in (vs if vs!=['air'] else ['cloud_cover']+(['wind_speed_10m'] if m in('ncep_nbm_conus','ukmo_global_deterministic_10km','cmc_gem_gdps_15km') else ['wind_u_component_10m','wind_v_component_10m'])): T.append((m,d,v,kind))
    np.random.default_rng(0).shuffle(T); T=[tuple(map(str,x)) for x in T]
    t=time.time()
    with ProcessPoolExecutor(4) as e: R=sum(e.map(w,[T[i::16] for i in range(16)]),[])
    print(len(T),'files',round(time.time()-t),'s; fails',len(R)); print('\n'.join(R[:40]))
