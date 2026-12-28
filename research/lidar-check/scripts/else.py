# python3 else.py : an 8 km box in each other place: lidar on 50 m squares, ground from Mapterhorn z13, trees from ESA WorldCover
import json,math,os,subprocess,urllib.request,numpy as np,rasterio
from concurrent.futures import ThreadPoolExecutor
from rasterio.warp import transform,reproject,Resampling,transform_bounds
from rasterio.transform import from_origin
from scipy.ndimage import uniform_filter,map_coordinates,correlate1d as c1
from PIL import Image
PICK={('USCASJ',2017),('USCATB',2017),('USCASJ',2018),('USCAKC',2018),('USCAMB',2018),('USCOCB',2017),('USCOGE',2017),('USCOGE',2018),('USCOCM',2018),('USCOBR',2018),('USCOFR',2020),('USCOCP',2020),('USUTLC',2020),('USIDBS',2020)}
L=[]
for s,d,u,_ in json.load(open('aso/list.json')):
    y=int(d[:4])-(int(d[4:6])<9)
    if (s,y) in PICK and d[4:]<='0503': L.append((s,d,u,y))
def dl(a):
    s,d,u,y=a;f=f'aso/{s}_{d}.tif'
    if not os.path.exists(f): subprocess.run(['curl','-sSL','--fail','--retry','3','-o',f+'.p',u],check=True);os.rename(f+'.p',f)
with ThreadPoolExecutor(4) as ex: list(ex.map(dl,L))
def px(la,lo,z):
    n=512*2**z;s=np.sin(np.radians(la));return (np.asarray(lo)+180)/360*n,(.5-np.log((1+s)/(1-s))/4/np.pi)*n
def tile(a):
    z,x,y=a;f=f'tiles/{z}_{x}_{y}.webp'
    if not os.path.exists(f): open(f,'wb').write(urllib.request.urlopen(urllib.request.Request(f'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read())
    d=np.asarray(Image.open(f).convert('RGB')).astype('f4');return x,y,d[...,0]*256+d[...,1]+d[...,2]/256-32768
def heights(la,lo):
    a,b=px(la,lo,13);x0,x1,y0,y1=int(a.min()//512),int(a.max()//512),int(b.min()//512),int(b.max()//512);A=np.zeros(((y1-y0+1)*512,(x1-x0+1)*512),'f4')
    with ThreadPoolExecutor(8) as ex:
        for x,y,h in ex.map(tile,[(13,x,y) for x in range(x0,x1+1) for y in range(y0,y1+1)]): A[(y-y0)*512:(y-y0)*512+512,(x-x0)*512:(x-x0)*512+512]=h
    return map_coordinates(A,[b-.5-y0*512,a-.5-x0*512],order=1,mode='nearest')
def sl(h,m,C):
    k=max(1,int(round(m/2/C)));o=np.arange(-k,k+1.);q=(o**2).sum()*len(o)*C;u=np.ones(len(o));return c1(c1(h,o,1),u,0)/q,-c1(c1(h,o,0),u,1)/q
P=[]
for s,y in sorted(PICK):
    F=sorted([a for a in L if a[0]==s and a[3]==y],key=lambda a:a[1]);out=f'aso/{s}_{y}.npz'
    with rasterio.open(f'aso/{s}_{F[0][1]}.tif') as r:
        # the 8 km box with the most measured ground, on a 1 km step
        q=max(1,int(round(50/r.res[0])));a=r.read(1,out_shape=(r.height//q,r.width//q),resampling=Resampling.nearest).astype('f4');v=np.isfinite(a)&(a>=0)&(a<30)&(a!=(r.nodata if r.nodata is not None else -9999));C=r.res[0]*r.width/(r.width//q);n=int(8000/C);m=uniform_filter(v*1.,n,mode='constant');i=np.unravel_index(m.argmax(),m.shape);cx,cy=r.xy(int((i[0]+.5)*r.height/v.shape[0]),int((i[1]+.5)*r.width/v.shape[1]));crs=r.crs
    X0=round(cx-4000,-2);Y1=round(cy+4000,-2);t50=from_origin(X0,Y1,50,50);SD=[]
    for f in F:
        with rasterio.open(f'aso/{s}_{f[1]}.tif') as r:
            nd=r.nodata if r.nodata is not None else -9999;d=np.full((160,160),np.nan,'f4');reproject(rasterio.band(r,1),d,dst_transform=t50,dst_crs=crs,src_nodata=nd,dst_nodata=np.nan,resampling=Resampling.average);d[(d<0)|(d>30)]=np.nan;SD.append(d)
    g=10;x=X0-500+(np.arange(900)+.5)*g;yy=Y1+500-(np.arange(900)+.5)*g;X,Y=np.meshgrid(x,yy);lo,la=map(np.array,transform(crs,4326,X.ravel(),Y.ravel()));H=heights(la,lo).reshape(X.shape).astype('f4')
    e2,n2=sl(H,20,g);e5,n5=sl(H,50,g);S=np.degrees(np.arctan(np.hypot(e2,n2)));I,J=np.mgrid[:900,:900];sx=[]
    for az in(240,255,270,285,300):
        a=np.radians(az);b=np.full(H.shape,-9.,'f4')
        for r in range(20,301,40): b=np.maximum(b,(map_coordinates(H,[I-np.cos(a)*r/g,J+np.sin(a)*r/g],order=1,mode='nearest')-H)/r)
        sx.append(np.degrees(np.arctan(b)))
    box=lambda a:a[50:850,50:850].reshape(160,5,160,5).mean((1,3))
    b=transform_bounds(crs,4326,X0,Y1-8000,X0+8000,Y1);tr=np.zeros((160,160),'f4')
    for la0 in {int(b[1]//3*3),int(b[3]//3*3)}:
        for lo0 in {int(b[0]//3*3),int(b[2]//3*3)}:
            with rasterio.open(f'/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_N{la0:02d}W{-lo0:03d}_Map.tif') as r:
                w=rasterio.windows.from_bounds(max(b[0],lo0),max(b[1],la0),min(b[2],lo0+3),min(b[3],la0+3),r.transform).round_offsets().round_lengths();a=(r.read(1,window=w)==10).astype('f4');d=np.zeros((160,160),'f4');reproject(a,d,src_transform=r.window_transform(w),src_crs=r.crs,dst_transform=t50,dst_crs=crs,resampling=Resampling.average);tr=np.maximum(tr,d)
    D=dict(z=box(H),slope=box(S),e=box(e5),n=box(n5),t100=box(H-uniform_filter(H,11)),t300=box(H-uniform_filter(H,31)),sx=box(np.mean(sx,0)),tree=tr)
    ok=np.isfinite(SD[0])&(tr<.1);Z=np.percentile(D['z'][ok],[2,50,98]) if ok.sum()>200 else np.percentile(D['z'],[2,50,98])
    np.savez(out,sd=np.array(SD),days=[f[1] for f in F],x0=X0,y1=Y1,**D);cl,cp=[v[0] for v in transform(crs,4326,[X0+4000],[Y1-4000])]
    P.append(dict(id=f'{s}_{y}',y=y,lat=cp,lon=cl,Z=[round(float(v)) for v in Z],days=[f[1] for f in F]));print(P[-1],'valid',np.isfinite(SD[0]).mean().round(2),'open',ok.sum(),'steep open',(ok&(D['slope']>=25)).sum(),'depth',np.nanmean(SD[0][ok]).round(2),flush=True)
json.dump(P,open('aso/places.json','w'))
