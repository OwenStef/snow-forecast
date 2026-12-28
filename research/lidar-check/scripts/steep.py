# python3 steep.py ground.npy : the map's steepness beside the lidar ground's, at the same 5 m points
import sys,math,numpy as np
from rasterio.warp import transform
from scipy.ndimage import map_coordinates,correlate1d as c,uniform_filter
from lid import X0,Y0,X1,Y1,C5
G=np.load(sys.argv[1]);x=X0+(np.arange(G.shape[1])+.5)*C5;y=Y1-(np.arange(G.shape[0])+.5)*C5;X,Y=np.meshgrid(x,y)
lo,la=map(np.array,transform(32611,4326,X.ravel(),Y.ravel()));s=np.sin(np.radians(la))
def tile(z):
    q=np.load(f'mt{z}.npz');n=512*2**z
    return map_coordinates(q['h'],[(.5-np.log((1+s)/(1-s))/4/np.pi)*n-.5-q['y0'],(lo+180)/360*n-.5-q['x0']],order=1,mode='nearest').reshape(X.shape).astype('f4')
def sl(h,m):
    k=max(1,int(round(m/2/C5)));o=np.arange(-k,k+1.);q=(o**2).sum()*len(o)*C5;u=np.ones(len(o));return np.degrees(np.arctan(np.hypot(c(c(h,o,1),u,0)/q,c(c(h,o,0),u,1)/q)))
ok=np.isfinite(G);ok&=uniform_filter(ok*1.,7)>.999;ok[:20]=ok[-20:]=False;H=np.where(np.isfinite(G),G,0)
T={'lidar 10 m':sl(H,10),'lidar 20 m':sl(H,20),'lidar 50 m':sl(H,50)}
for z in(13,14):
    h=tile(z);e=(h-H)[ok];print(f'zoom {z}: height less lidar, median {np.median(e):+.2f} m, spread {np.percentile(np.abs(e-np.median(e)),68):.2f} m')
    for m in(10,20): T[f'map z{z} {m} m']=sl(h,m)
print('points',ok.sum());print('share of ground at 25, 30, 35, 40, 45 degrees or more')
for k,v in T.items(): print(f'{k:16s}',' '.join(f'{100*(v[ok]>=t).mean():5.1f}%' for t in(25,30,35,40,45)))
for r in('lidar 10 m','lidar 20 m'):
    print(f'\nagainst {r}: map bias on ground of 30-35, 35-40, 40-45, 45+; share of 30+ ground shown as 30+, as 25+; share shown as 30+ that is')
    R=T[r][ok]
    for k,v in T.items():
        if k==r: continue
        v=v[ok];print(f'{k:16s}',' '.join(f'{(v-R)[(R>=a)&(R<b)].mean():+5.1f}' for a,b in((30,35),(35,40),(40,45),(45,91))),f'| {100*(v[R>=30]>=30).mean():.0f}% {100*(v[R>=30]>=25).mean():.0f}% {100*(R[v>=30]>=30).mean():.0f}%')
