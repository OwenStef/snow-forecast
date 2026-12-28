import json,numpy as np,rasterio
from rasterio.warp import transform
src=open('else.py').read();exec(src[src.index('def px('):src.index('P=[]')],globals()|{}) if False else None
import math,os,urllib.request
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import map_coordinates
from PIL import Image
exec(src[src.index('def px('):src.index('def sl(')])
from wind import blow,windy
for p in json.load(open('aso/places.json')):
    if 'COGE' in p['id'] or 'COFR' in p['id'] or os.path.exists(f"aso/feat_{p['id']}.npz"): continue
    q=np.load(f"aso/{p['id']}.npz");crs=rasterio.open(f"aso/{p['id'][:6]}_{p['days'][0]}.tif").crs;x=q['x0']-500+(np.arange(900)+.5)*10;y=q['y1']+500-(np.arange(900)+.5)*10;X,Y=np.meshgrid(x,y)
    lo,la=map(np.array,transform(crs,4326,X.ravel(),Y.ravel()));H=heights(la,lo).reshape(X.shape).astype('f4');az=blow(f"aso/wx_{p['id']}.json")[0]
    np.savez(f"aso/feat_{p['id']}.npz",az=az,**{k:v[50:850,50:850].reshape(160,5,160,5).mean((1,3)) for k,v in windy(H,az).items()});print(p['id'],round(az))
