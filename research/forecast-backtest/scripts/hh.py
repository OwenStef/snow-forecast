import urllib.request,re,pandas as pd,numpy as np,json,io,sys
from concurrent.futures import ThreadPoolExecutor as T
B='https://noaa-ghcnh-pds.s3.amazonaws.com/'
def ls(p):
    o=[];t=''
    while 1:
        x=urllib.request.urlopen(B+'?list-type=2&prefix='+p+(('&continuation-token='+urllib.request.quote(t)) if t else '')).read().decode(); o+=re.findall('<Key>([^<]*)',x); m=re.search('<NextContinuationToken>([^<]*)',x)
        if not m: return o
        t=m[1]
k=ls('hourly/access/by-year/2026/psv/'); json.dump(k,open('hh_keys.json','w')); print(len(k),k[:2])
c=[x for x in k if any(f'GHCNh_{q}' in x for q in ('IT','NO','SW','JA','SP','SZ','AU','FR','GM','CA'))]; print(len(c))
def f(x):
    r=urllib.request.Request(B+x,headers={'Range':'bytes=0-1500'}); return urllib.request.urlopen(r).read().decode(errors='replace')
print(f(c[0]))
