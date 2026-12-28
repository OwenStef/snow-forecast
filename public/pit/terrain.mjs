// The shape of the ground from finer heights: about 7 m apart where a country has shared them, mostly from laser scans, and 30 m elsewhere.
// Mapterhorn (mapterhorn.com) joins the open data of many countries into one set of tiles, free to use with credit. A red, green and blue value make one height.
// Zoom 14 was no closer to real pits than 13 and takes four times the tiles. How it was tested is in README.md, under the snow pit.
export const Z = 13, SIZE = 512, SLOPE = 20, WAY = 50;
const R = Math.PI / 180, HOST = 'https://tiles.mapterhorn.com/';
const pixel = (lat, lon) => { const n = SIZE * 2 ** Z, s = Math.sin(lat * R); return [(lon + 180) / 360 * n - .5, (.5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI) * n - .5]; };
// One tile as its red, green, blue and alpha values, or null where there is none at that zoom.
export async function picture(z, x, y) {
  const r = await fetch(`${HOST}${z}/${x}/${y}.webp`, { signal: AbortSignal.timeout(20000) }); if (r.status === 404) return null; if (!r.ok) throw new Error('The map of the ground did not load.');
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = SIZE;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, SIZE, SIZE).data;
}
// Some browsers change a few colors in every picture a page reads, to stop tracking. One step of red is 256 m, so that shows as cliffs all over the tile.
export function decode(d) {
  const h = new Float32Array(SIZE * SIZE); let cliffs = 0;
  for (let i = 0; i < h.length; i++) { h[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768; if (i % SIZE && Math.abs(h[i] - h[i - 1]) > 120) cliffs++; }
  if (cliffs > h.length / 2000) throw new Error('This browser changes the map of the ground as it is read.');
  return h;
}
// A quarter of the tile one zoom out, stretched to a whole one.
export function quarter(h, right, low) {
  const o = new Float32Array(SIZE * SIZE), at = (v, half) => { const p = (v + .5) / 2 - .5 + half * SIZE / 2, a = Math.min(SIZE - 2, Math.max(0, Math.floor(p))); return [a, p - a]; };
  for (let y = 0; y < SIZE; y++) { const [b, v] = at(y, low); for (let x = 0; x < SIZE; x++) { const [a, u] = at(x, right), i = b * SIZE + a; o[y * SIZE + x] = (h[i] * (1 - u) + h[i + 1] * u) * (1 - v) + (h[i + SIZE] * (1 - u) + h[i + SIZE + 1] * u) * v; } }
  return o;
}
// The ground in a box [south, west, north, east], with every tile it needs loaded: height(lat, lon) in meters. height.fine is false when some of it is the 30 m map.
export async function ground([s, w, n, e], tile = picture) {
  const [x0, y0] = pixel(n, w).map(v => Math.floor(v / SIZE)), [x1, y1] = pixel(s, e).map(v => Math.floor((Math.floor(v) + 1) / SIZE)), T = new Map(), out = new Map(), jobs = []; let fine = true;
  const load = async (x, y) => {
    let d = await tile(Z, x, y); if (d) return T.set(x + '/' + y, decode(d)); fine = false;
    const X = x >> 1, Y = y >> 1, k = X + '/' + Y; if (!out.has(k)) out.set(k, Promise.resolve(tile(Z - 1, X, Y)).then(d => { if (!d) throw new Error('There is no map of the ground here.'); return decode(d); }));
    T.set(x + '/' + y, quarter(await out.get(k), x & 1, y & 1));
  };
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push(load(x, y));
  await Promise.all(jobs);
  const at = (x, y) => T.get(Math.floor(x / SIZE) + '/' + Math.floor(y / SIZE))[(y % SIZE) * SIZE + x % SIZE];
  return Object.assign((lat, lon) => { const [x, y] = pixel(lat, lon), a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v; }, { fine });
}
// The flat plane that fits a square of `over` meters best, as the rise per meter to the north and to the east. One rock or road cut hardly moves it.
export function plane(height, lat, lon, over) {
  const m = over / 111195, c = Math.cos(lat * R); let n = 0, e = 0;
  for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) { const h = height(lat + i / 10 * m, lon + k / 10 * m / c); n += i * h; e += k * h; }
  return [n / 121 / over, e / 121 / over]; // the squares of i, or of k, add up to 1210, and one step is a tenth of the square
}
// Steepness over 20 m, because it changes within a few steps, and the way it faces over 50 m. Both widths were closest to real pits.
export function lie(height, lat, lon) {
  const [n, e] = plane(height, lat, lon, SLOPE), [N, E] = plane(height, lat, lon, WAY);
  return { elev: height(lat, lon), slope: Math.atan(Math.hypot(n, e)) / R, aspect: (Math.atan2(-E, -N) / R + 360) % 360, fine: height.fine };
}
export async function point(lat, lon, tile) { const d = WAY / 111195, e = d / Math.cos(lat * R); return lie(await ground([lat - d, lon - e, lat + d, lon + e], tile), lat, lon); }
