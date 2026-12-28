# Mapterhorn heights over the area, z13 and z14, saved as arrays; height range of the area
import math,sys,os,io,urllib.request,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
S,N,W,E=43.905,43.985,-115.738,-115.633
def px(la,lo,z):
    n=512*2**z;s=math.sin(math.radians(la));return (lo+180)/360*n,(.5-math.log((1+s)/(1-s))/4/math.pi)*n
def get(a):
    z,x,y=a;f=f'tiles/{z}_{x}_{y}.webp'
    if not os.path.exists(f):
        r=urllib.request.Request(f'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',headers={'User-Agent':'Mozilla/5.0'})
        try: open(f,'wb').write(urllib.request.urlopen(r,timeout=30).read())
        except urllib.error.HTTPError as e: return a,None
    d=np.asarray(Image.open(f).convert('RGB')).astype('f4');return a,d[...,0]*256+d[...,1]+d[...,2]/256-32768
for z in (13,14):
    x0,y0=[int(v//512) for v in px(N,W,z)];x1,y1=[int(v//512) for v in px(S,E,z)]
    J=[(z,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]
    A=np.full(((y1-y0+1)*512,(x1-x0+1)*512),np.nan,'f4')
    with ThreadPoolExecutor(8) as ex:
        for (z_,x,y),d in ex.map(get,J):
            if d is not None: A[(y-y0)*512:(y-y0+1)*512,(x-x0)*512:(x-x0+1)*512]=d
    np.savez(f'mt{z}.npz',h=A,x0=x0*512,y0=y0*512);a,b=[int(v) for v in px(N,W,z)];c,d=[int(v) for v in px(S,E,z)];Q=A[b-y0*512:d-y0*512,a-x0*512:c-x0*512]
    print(z,len(J),'missing',np.isnan(Q).mean(),'height pct',np.nanpercentile(Q,[0,1,25,50,75,99,100]).round())
