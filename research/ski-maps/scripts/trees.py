# Where trees stand on each ski area, for the opening view of its trail map: public/trees/ID.webp (white is trees) and boxes.json.
#   pip install numpy pillow rasterio
#   python3 -I research/ski-maps/scripts/trees.py [ID ...]
# Trees: ESA WorldCover 2021, 10 m squares, CC BY 4.0. A box is [left, top, side] of a square, as parts of the world in Web Mercator.
import concurrent.futures as cf, io, json, math, os, sys
import numpy as np, rasterio
from PIL import Image, ImageFilter
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from rasterio.warp import reproject
from rasterio.transform import from_origin
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); RUNS = ROOT + '/public/runs/'; OUT = ROOT + '/public/trees/'; os.makedirs(OUT, exist_ok=True)
URL = '/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}{:02d}{}{:03d}_Map.tif'
WORLD = 40075016.68; X = lambda lon: (lon + 180) / 360
Y = lambda lat: .5 - math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) / 2 / math.pi
LAT = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y))))
def box(f):  # every run and lift, with room around them for the hills nearby
    P = []
    for r in f['runs'] + f['lifts']:
        for a in r['at']:
            y = x = 0
            for i in range(0, len(a), 2): y += a[i]; x += a[i + 1]; P.append((X(x / 1e5), Y(y / 1e5)))
    x0, x1, y0, y1 = min(p[0] for p in P), max(p[0] for p in P), min(p[1] for p in P), max(p[1] for p in P); m = WORLD * math.cos(math.radians(LAT((y0 + y1) / 2)))
    s = max(x1 - x0, y1 - y0) * 1.8 + 1500 / m; return (x0 + x1) / 2 - s / 2, (y0 + y1) / 2 - s / 2, s, m
def one(k):
    x, y, s, m = box(json.load(open(RUNS + k + '.json'))); n = min(1000, max(200, round(s * m / 10))); out = np.zeros((n, n), 'u1'); W, S, E, N = x * 360 - 180, LAT(y + s), (x + s) * 360 - 180, LAT(y)
    to = from_origin((x - .5) * WORLD, (.5 - y) * WORLD, s * WORLD / n, s * WORLD / n)
    for lo in range(math.floor(W / 3) * 3, math.ceil(E / 3) * 3, 3):
        for la in range(math.floor(S / 3) * 3, math.ceil(N / 3) * 3, 3):
            u = URL.format('N' if la >= 0 else 'S', abs(la), 'E' if lo >= 0 else 'W', abs(lo))
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=1), rasterio.open(u) as d:
                w = from_bounds(max(W, lo), max(S, la), min(E, lo + 3), min(N, la + 3), d.transform); a = d.read(1, window=w); part = np.zeros_like(out)
                reproject((a == 10).astype('u1') * 255, part, src_transform=d.window_transform(w), src_crs=d.crs, dst_transform=to, dst_crs='EPSG:3857', resampling=Resampling.average); out = np.maximum(out, part)
    im = Image.fromarray(np.where(out > 127, 255, 0).astype('u1')).filter(ImageFilter.MedianFilter(3)); im.convert('RGB').save(OUT + k + '.webp', lossless=True, quality=100, method=6)
    return k, [round(x, 8), round(y, 8), round(s, 8)], n, float((out > 127).mean())
if __name__ == '__main__':
    ids = sys.argv[1:] or json.load(open(RUNS + 'index.json')); B = json.load(open(OUT + 'boxes.json')) if os.path.exists(OUT + 'boxes.json') else {}
    def safe(k):
        try: return one(k)
        except Exception as e: return k, None, 0, repr(e)[:160]
    with cf.ThreadPoolExecutor(12) as ex:
        for k, b, n, t in ex.map(safe, ids):
            if b: B[k] = b
            else: print('FAILED', k, t, flush=True); continue
            if len(ids) < 9: print(k, b, n, round(t, 2), os.path.getsize(OUT + k + '.webp') // 1024, 'KB', flush=True)
    json.dump(dict(sorted(B.items())), open(OUT + 'boxes.json', 'w'), separators=(',', ':'))
