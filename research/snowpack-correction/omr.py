import omfiles,requests,threading
from fsspec.spec import AbstractFileSystem
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry
_s=requests.Session(); _s.mount('https://',HTTPAdapter(pool_connections=4,pool_maxsize=128,max_retries=Retry(6,backoff_factor=.3,status_forcelist=[500,502,503,504])))
B='https://openmeteo.s3.amazonaws.com/'
stat=dict(n=0,b=0)
class FS(AbstractFileSystem):
    protocol='x'; cachable=False
    def __init__(s,*a,**k): super().__init__(*a,**k); s.sz={}
    def info(s,p,**k):
        if p not in s.sz:
            r=_s.head(B+p,timeout=60); r.raise_for_status(); s.sz[p]=int(r.headers['content-length'])
        return dict(name=p,size=s.sz[p],type='file')
    def size(s,p): return s.info(p)['size']
    def cat_file(s,path=None,start=None,end=None,**k):
        r=_s.get(B+path,headers={'Range':f'bytes={start}-{end-1}'},timeout=60); r.raise_for_status(); stat['n']+=1; stat['b']+=len(r.content); return r.content
class Whole(FS):
    def cat_file(s,path=None,start=None,end=None,**k):
        if not hasattr(s,'buf'): s.buf=_s.get(B+path,timeout=100).content
        return s.buf[start:end]
def open_whole(p): return omfiles.OmFileReader.from_fsspec(Whole(skip_instance_cache=True),p)
def open_om(p): return omfiles.OmFileReader.from_fsspec(FS(skip_instance_cache=True),p)
