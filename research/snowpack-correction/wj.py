# winters 2024-25 and 2025-26, first hours of each run joined (Open-Meteo archive), at the western stations
import sys,os,pickle,time,numpy as np,pandas as pd
from concurrent.futures import ThreadPoolExecutor,ProcessPoolExecutor
from omr import *; from omr import _s
P=pd.read_pickle('P.pkl');G=pickle.load(open('G.pkl','rb'));W=['tahoe','california','northwest','idaho','utah','colorado','rockies','southwest']
snow=np.where((P.kind=='snow').values)[0];S=P.iloc[snow];keep=np.where(S.region.isin(W).values)[0]  # position in S.pkl
M={'ncep_nbm_conus':(2345,313,3600),'ncep_hrrr_conus':(1799,145,3600),'ncep_gfs013':(3072,481,3600),'ecmwf_ifs025':(1440,104,10800),'dwd_icon':(2879,253,3600),'ukmo_global_deterministic_10km':(2560,193,3600),'meteofrance_arpege_world025':(1440,210,3600)}
BS=1<<17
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
    m,v,c=a;f=f'wj/{m}_{v}_{c}.npy'
    if os.path.exists(f):return 0
    nx=M[m][0];Y,X,_=G[m];Y=Y[snow][keep];X=X[snow][keep];ok=Y>=0;id_=Y.astype(int)*nx+X.astype(int)
    try:
        r=omfiles.OmFileReader.from_fsspec(Blk(skip_instance_cache=True),f'data/{m}/{v}/chunk_{c}.om');o=np.full((len(keep),M[m][1]),np.nan,np.float32)
        for n in np.where(ok)[0][np.argsort(id_[ok])]:o[n]=r[(int(id_[n]),slice(None))] if len(r.shape)==2 else r[(int(id_[n]//nx),int(id_[n]%nx),slice(None))]
    except Exception as e:return f'{a} {str(e)[:80]}'
    np.save(f+'.tmp.npy',o);os.rename(f+'.tmp.npy',f);return 0
def w(ts):
    with ThreadPoolExecutor(12) as e:return [x for x in e.map(one,ts) if x]
if __name__=='__main__':
    T=[]
    for m,(nx,L,dt) in M.items():
        for a,b in(('2024-10-01','2025-05-31'),('2025-10-01','2026-05-31')):
            for c in range(int(pd.Timestamp(a).timestamp()//dt//L),int(pd.Timestamp(b).timestamp()//dt//L)+1):
                for v in ['precipitation']+(['temperature_2m'] if m=='ncep_nbm_conus' else []):T.append((m,v,c))
    if len(sys.argv)>1:T=T[:int(sys.argv[1])]
    np.random.default_rng(0).shuffle(T);T=[(a,b,int(c)) for a,b,c in T];t=time.time()
    with ProcessPoolExecutor(4) as e:R=sum(e.map(w,[T[i::16] for i in range(16)]),[])
    print(len(T),'files',round(time.time()-t),'s fails',len(R),R[:10])
