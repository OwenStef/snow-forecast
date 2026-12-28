// A route on the ground: heights along a line, which way the slope under it faces, and the stretches that need their own modeled snow.
// Heights come from the free Terrain Tiles on AWS (about 10 m in the lower 48, coarser in Canada and Alaska). They are good enough for the way a
// slope faces. They read steep ground too gentle, so nothing here is shown as a steepness.
export const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const LONGEST = 16, Z = 14, STEP = .025;
const R = Math.PI / 180, URL_ = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';
export const apart = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos((a[0] + b[0]) / 2 * R));
export const length = line => line.slice(1).reduce((n, p, i) => n + apart(line[i], p), 0);

const pixel = (lat, lon) => { const n = 256 * 2 ** Z, s = Math.sin(lat * R); return [(lon + 180) / 360 * n - .5, (.5 - Math.log((1 + s) / (1 - s)) / 4 / Math.PI) * n - .5]; };
async function picture(x, y) {
  const r = await fetch(`${URL_}${Z}/${x}/${y}.png`); if (!r.ok) throw new Error('The heights for this route did not load.');
  const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); return g.getImageData(0, 0, 256, 256).data;
}
// height(lat, lon) in meters, from tiles fetched once. tile(x, y) gives a tile's 256 x 256 RGBA values.
export function heights(tile = picture) {
  const got = new Map(), load = (x, y) => { const k = x + '/' + y; if (!got.has(k)) got.set(k, Promise.resolve(tile(x, y)).catch(e => { got.delete(k); throw e; })); return got.get(k); };
  const at = async (x, y) => { const d = await load(x >> 8, y >> 8), i = ((y & 255) * 256 + (x & 255)) * 4; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };
  return async (lat, lon) => {
    const [x, y] = pixel(lat, lon), a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, [p, q, r, s] = await Promise.all([at(a, b), at(a + 1, b), at(a, b + 1), at(a + 1, b + 1)]);
    return (p * (1 - u) + q * u) * (1 - v) + (r * (1 - u) + s * u) * v;
  };
}
// A point every 25 m: { lat, lon, km, z, north, east }, where north and east are how fast the ground rises that way over 80 m.
export async function walk(line, height) {
  const P = []; let km = 0;
  for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], d = apart(a, b), n = Math.max(1, Math.round(d / STEP)); for (let k = i ? 1 : 0; k <= n; k++) P.push({ lat: a[0] + (b[0] - a[0]) * k / n, lon: a[1] + (b[1] - a[1]) * k / n, km: km + d * k / n }); km += d; }
  const s = 40 / 111200;
  await Promise.all(P.map(async p => {
    const e = s / Math.cos(p.lat * R), [z, n, o, r, l] = await Promise.all([[0, 0], [s, 0], [-s, 0], [0, e], [0, -e]].map(([a, b]) => height(p.lat + a, p.lon + b)));
    p.z = z; p.north = (n - o) / 80; p.east = (r - l) / 80;
  }));
  return P;
}
// Ground under 10 degrees on this map counts as flat, because which way it faces says little.
const facing = (n, e) => Math.hypot(n, e) < Math.tan(10 * R) ? 'flat' : SIDES[Math.round(Math.atan2(-e, -n) / R / 45 + 8) % 8];
// Splits the walk into stretches: { side, band, from, to [places in P] }. A band is a slice of height that gets its own weather, at most `most` of them.
export function split(P, { least = .12, tall = 250, most = 4 } = {}) {
  const zs = P.map(p => p.z), low = Math.min(...zs), high = Math.max(...zs), n = Math.min(most, Math.max(1, Math.ceil((high - low) / tall))), size = (high - low) / n || 1;
  const bands = Array.from({ length: n }, (_, i) => low + size * (i + .5));
  // Averaged over 100 m of the line, so that one gully or boulder field does not make a stretch of its own.
  const S = P.map((_, i) => { const w = P.slice(Math.max(0, i - 2), i + 3); return { side: facing(w.reduce((s, p) => s + p.north, 0) / w.length, w.reduce((s, p) => s + p.east, 0) / w.length), band: Math.min(n - 1, Math.floor((zs[i] - low) / size)) }; });
  const run = []; S.forEach((s, i) => { const l = run.at(-1); if (l && l.side === s.side && l.band === s.band) l.to = i; else run.push({ ...s, from: i, to: i }); });
  // The shortest stretch joins its longer neighbor until all are long enough to matter on the ground.
  const long = r => P[Math.min(P.length - 1, r.to + 1)].km - P[r.from].km;
  while (run.length > 1) {
    let k = 0; for (let i = 1; i < run.length; i++) if (long(run[i]) < long(run[k])) k = i; if (long(run[k]) >= least) break;
    const a = run[k - 1], b = run[k + 1], to = !a ? b : !b ? a : long(a) >= long(b) ? a : b; to.from = Math.min(to.from, run[k].from); to.to = Math.max(to.to, run[k].to); run.splice(k, 1);
    for (let i = run.length - 1; i > 0; i--) if (run[i].side === run[i - 1].side && run[i].band === run[i - 1].band) { run[i - 1].to = run[i].to; run.splice(i, 1); }
  }
  return { bands, parts: run };
}
// Feet climbed and dropped, ignoring ripples under 5 m that come from the map and not the ground.
export function climb(P) { let up = 0, down = 0, at = P[0].z; for (const { z } of P) { if (z - at > 5) { up += z - at; at = z; } else if (at - z > 5) { down += at - z; at = z; } } return { up, down }; }
