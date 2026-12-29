# The ground under the map of each region: public/ground/ID.webp (the land in winter, painted from its shape and its forest), ID-h.webp (height) and ID.json (box, water, roads, towns).
#   pip install numpy pillow mapbox_vector_tile rasterio
#   python3 research/ski-maps/scripts/ground.py [REGION ...]
# Heights: Mapterhorn. Water, roads, borders and towns: OpenStreetMap, through OpenFreeMap's tiles in the OpenMapTiles layout. Forest: ESA WorldCover 2021, CC BY 4.0.
# Where the box of a region is the same as before, only the picture is made again. --all makes everything.
import io, json, math, os, sys, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image
import mapbox_vector_tile as mvt, rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject
from rasterio.windows import from_bounds
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); OUT = ROOT + '/public/ground/'; os.makedirs(OUT, exist_ok=True)
BUSY = {'honshu', 'midwest', 'mid-atlantic', 'canada-east'}  # so many big roads that only the motorways are drawn
ALL = '--all' in sys.argv; LONG = 1700  # pixels on the longer side
UA = {'User-Agent': 'snow-map-build'}
def get(u):
    for k in range(4):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=40).read()
        except urllib.error.HTTPError as e:
            if e.code in (204, 404): return None
        except Exception: pass
    raise SystemExit('no answer: ' + u)
X = lambda lon: (lon + 180) / 360
Y = lambda lat: .5 - math.log(math.tan(math.pi / 4 + math.radians(lat) / 2)) / 2 / math.pi
LAT = lambda y: math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y))))
def view(P, W):  # the same sum as view() in public/region-map.js
    x0, x1, y0, y1 = min(X(p['lon']) for p in P), max(X(p['lon']) for p in P), min(Y(p['lat']) for p in P), max(Y(p['lat']) for p in P)
    least = .3 / 360; cx, cy = (x0 + x1) / 2, (y0 + y1) / 2; sx, sy = max(least, x1 - x0) * 1.24, max(least, y1 - y0) * 1.2
    H = max(min(W, 420), 26 * len(P) if W < 560 else 0, min(640, W * sy / sx)); H = min(640, H); k = min(W / sx, H / sy)
    return cx - W / 2 / k, cy - H / 2 / k, cx + W / 2 / k, cy + H / 2 / k
def heights(box, w, h):
    z = min(12, max(3, math.ceil(math.log2(w / (box[2] - box[0]) / 512)))); n = 2 ** z
    a, b, c, d = [int(v * n) for v in box]; big = np.zeros(((d - b + 1) * 512, (c - a + 1) * 512), 'f4')
    def one(t):
        i, j = t; r = get(f'https://tiles.mapterhorn.com/{z}/{i}/{j}.webp')
        if r: p = np.asarray(Image.open(io.BytesIO(r)).convert('RGB')).astype('f4'); big[(j - b) * 512:(j - b + 1) * 512, (i - a) * 512:(i - a + 1) * 512] = p[..., 0] * 256 + p[..., 1] + p[..., 2] / 256 - 32768
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(one, [(i, j) for i in range(a, c + 1) for j in range(b, d + 1)]))
    im = Image.fromarray(big, 'F').resize((w, h), Image.BOX if big.shape[1] > w * 2 else Image.BILINEAR, box=((box[0] * n - a) * 512, (box[1] * n - b) * 512, (box[2] * n - a) * 512, (box[3] * n - b) * 512))
    return np.asarray(im), z
def shade(H, m):
    up = min(5, max(1.1, m / 60))  # wide maps need taller mountains
    gy, gx = np.gradient(H * up, m); out = 0
    for az, w in ((315, .62), (270, .2), (0, .18)):  # light mostly from the northwest
        a, t = math.radians(az), math.radians(42); out = out + w * np.clip((math.sin(t) + math.cos(t) * (gy * math.cos(a) - gx * math.sin(a))) / np.sqrt(1 + gx ** 2 + gy ** 2), 0, 1)
    return out
COVER = '/vsicurl/https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_{}{:02d}{}{:03d}_Map.tif'
def forest(box, w, h):  # the share of each pixel under trees, 0 to 1
    x, y, x1, y1 = box; W, S, E, N = x * 360 - 180, LAT(y1), x1 * 360 - 180, LAT(y); G = 40075016.68; to = from_origin((x - .5) * G, (.5 - y) * G, (x1 - x) * G / w, (y1 - y) * G / h); out = np.zeros((h, w), 'f4')
    def one(t):
        lo, la = t; a, b, c, d = max(W, lo), max(S, la), min(E, lo + 3), min(N, la + 3); part = np.zeros_like(out)
        try:
            with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR', GDAL_HTTP_MAX_RETRY=4, GDAL_HTTP_RETRY_DELAY=1), rasterio.open(COVER.format('N' if la >= 0 else 'S', abs(la), 'E' if lo >= 0 else 'W', abs(lo))) as f:
                win = from_bounds(a, b, c, d, f.transform); n = max(1, math.ceil((c - a) / 360 / (x1 - x) * w * 3)); m = max(1, math.ceil(n * (d - b) / (c - a) * 1.4)); v = f.read(1, window=win, out_shape=(m, n)); from_ = from_origin(a, d, (c - a) / n, (d - b) / m)
        except rasterio.errors.RasterioIOError: return part  # open sea has no tile
        reproject((v == 10).astype('f4'), part, src_transform=from_, src_crs='EPSG:4326', dst_transform=to, dst_crs='EPSG:3857', resampling=Resampling.average); return part
    with cf.ThreadPoolExecutor(8) as ex:
        for part in ex.map(one, [(lo, la) for lo in range(math.floor(W / 3) * 3, math.ceil(E / 3) * 3, 3) for la in range(math.floor(S / 3) * 3, math.ceil(N / 3) * 3, 3)]): out = np.maximum(out, part)
    return out
def winter(s, H, f, lo, hi):  # snow in the sun and in blue shade, dark woods, and bare low ground. It is a picture, not where snow lies today.
    a, b = np.percentile(s, (2, 98)); l = np.clip((s - a) / (b - a), 0, 1)[..., None]; mix = lambda dark, light: np.array(dark) + (np.array(light) - np.array(dark)) * l
    t = np.clip((H - lo) / (hi - lo) / .3, 0, 1); bare = ((1 - t * t * (3 - 2 * t)) * .7)[..., None]; c = mix((126, 158, 212), (253, 254, 255)); c += (mix((150, 158, 150), (226, 224, 204)) - c) * bare
    return np.clip(c + (mix((40, 76, 88), (112, 152, 136)) - c) * (f * (.84 - .3 * np.clip((H - lo) / (hi - lo) / .8, 0, 1)))[..., None], 0, 255).astype('u1')
def thin(p, tol):
    if len(p) < 3: return p
    (ax, ay), (bx, by) = p[0], p[-1]; dx, dy = bx - ax, by - ay; n = dx * dx + dy * dy; far = 0; at = 0
    for i in range(1, len(p) - 1):
        u, v = p[i][0] - ax, p[i][1] - ay; t = max(0, min(1, (u * dx + v * dy) / n)) if n else 0; d = math.hypot(u - t * dx, v - t * dy)
        if d > far: far, at = d, i
    return [p[0], p[-1]] if far <= tol else thin(p[:at + 1], tol)[:-1] + thin(p[at:], tol)
def layers(box, w, h, tiles, busy):
    px = w / (box[2] - box[0]); z = max(4, min(11, math.floor(math.log2(px / 512)) + 1)); n = 2 ** z; a, b, c, d = [int(v * n) for v in box]
    water, roads, borders, towns = [], [], [], {}
    # A wide map shows only the biggest roads
    span = (box[2] - box[0]) * 360; keep = {'motorway', 'trunk'} | ({'primary'} if span < 6 else set()) | ({'secondary'} if span < 1.6 else set())
    if busy: keep = {'motorway'}
    def lines(g): return {'LineString': [g['coordinates']], 'MultiLineString': g['coordinates'], 'Polygon': g['coordinates'], 'MultiPolygon': [r for q in g['coordinates'] for r in q]}.get(g['type'], [])
    def tile(t): i, j = t; r = get(tiles.replace('{z}', str(z)).replace('{x}', str(i)).replace('{y}', str(j))); return t, mvt.decode(r, default_options={'y_coord_down': True}) if r else {}
    with cf.ThreadPoolExecutor(8) as ex: got = list(ex.map(tile, [(i, j) for i in range(a, c + 1) for j in range(b, d + 1)]))
    for (i, j), T in got:
        def at(p, e): return ((i + p[0] / e) / n - box[0]) * px, ((j + p[1] / e) / n - box[1]) * px
        def use(name, into, ok, tol=.6):
            L = T.get(name); e = L and L.get('extent', 4096)
            for f in (L or {'features': []})['features']:
                if not (v := ok(f['properties'])): continue
                for l in lines(f['geometry']):
                    p = [at(q, e) for q in l]; xs, ys = [q[0] for q in p], [q[1] for q in p]
                    if max(xs) < -20 or min(xs) > w + 20 or max(ys) < -20 or min(ys) > h + 20 or max(max(xs) - min(xs), max(ys) - min(ys)) < 5: continue
                    into.append((v, thin(p, tol)))
        use('water', water, lambda p: p.get('class') in ('lake', 'ocean', 'river') and not p.get('intermittent') and 1)
        use('transportation', roads, lambda p: p.get('class') in keep and not p.get('ramp') and {'motorway': 1, 'trunk': 1, 'primary': 2, 'secondary': 3}[p['class']], .8)
        use('boundary', borders, lambda p: p.get('admin_level') in (2, 4) and not p.get('maritime') and p['admin_level'], .8)
        for name in ('place', 'water_name'):
            L = T.get(name)
            for f in (L or {'features': []})['features']:
                p = f['properties']; g = f['geometry']
                if g['type'] != 'Point' or p.get('class') not in ('city', 'town', 'village', 'lake'): continue
                x, y = at(g['coordinates'], L.get('extent', 4096))
                if 0 < x < w and 0 < y < h: q = p.get('name:en') or p.get('name:latin') or p.get('name') or ''; towns.setdefault((q, p['class']), [q, round(x), round(y), {'city': 1, 'town': 2, 'village': 3, 'lake': 0}[p['class']], p.get('rank', 20)])
    return water, roads, borders, sorted(towns.values(), key=lambda t: (t[3], t[4])), z
def path(p, close=False):  # an SVG path in whole pixels, each step from the one before
    q = [(round(x), round(y)) for x, y in p]; o = f'M{q[0][0]} {q[0][1]}l'; s = []
    for (a, b), (c, d) in zip(q, q[1:]):
        if (a, b) != (c, d): s.append(f'{c - a} {d - b}')
    return o + ' '.join(s) + ('z' if close else '') if s else ''
def region(g, tiles):
    P = [r for r in g['resorts'] if r.get('lat')]; V = [view(P, W) for W in (300, 340, 362, 398, 440, 560, 700, 820)]
    box = [min(v[0] for v in V), min(v[1] for v in V), max(v[2] for v in V), max(v[3] for v in V)]; sx, sy = box[2] - box[0], box[3] - box[1]
    k = LONG / max(sx, sy); w, h = round(sx * k), round(sy * k); H, z = heights(box, w, h); m = 40075016 / k * math.cos(math.radians(LAT((box[1] + box[3]) / 2)))
    lo, hi = float(max(0, np.percentile(H, .5))), float(H.max()); s = shade(H, m)
    Image.fromarray(winter(s, H, forest(box, w, h), lo, hi)).save(OUT + g['id'] + '.webp', quality=52, method=6); old = OUT + g['id'] + '.json'
    if not ALL and os.path.exists(old) and np.allclose(json.load(open(old))['box'], box, atol=1e-9): return print(g['id'], w, h, 'picture only', os.path.getsize(OUT + g['id'] + '.webp') // 1024, flush=True)
    Image.fromarray((np.clip((H - lo) / (hi - lo), 0, 1) * 255).round().astype('u1')).save(OUT + g['id'] + '-h.webp', quality=80, method=6)
    water, roads, borders, towns, vz = layers(box, w, h, tiles, g['id'] in BUSY); join = lambda L, close=False: ''.join(path(p, close) for _, p in L)
    d = {'box': box, 'w': w, 'h': h, 'low': round(lo), 'high': round(hi), 'water': join(water, True), 'roads': [join([r for r in roads if r[0] == n]) for n in (1, 2, 3)], 'borders': [join([r for r in borders if r[0] == n]) for n in (2, 4)], 'towns': [t[:4] for t in towns][:220]}
    s = json.dumps(d, ensure_ascii=False, separators=(',', ':')); open(OUT + g['id'] + '.json', 'w').write(s)
    print(g['id'], w, h, 'z', z, vz, [round(os.path.getsize(OUT + g['id'] + e) / 1024) for e in ('.webp', '-h.webp', '.json')], len(towns), flush=True)
if __name__ == '__main__':
    R = json.loads(get('https://owenstef.github.io/snow-forecast/data/regions.json')); tiles = json.loads(get('https://tiles.openfreemap.org/planet'))['tiles'][0]; want = [a for a in sys.argv[1:] if a != '--all']
    for g in R:
        if not g.get('touring') and (not want or g['id'] in want): region(g, tiles)
