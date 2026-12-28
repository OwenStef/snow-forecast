// A route on the ground: heights along a line and around it, and the few points where modeling the snow says the most.
// Heights come from the free Terrain Tiles on AWS (about 10 m in the lower 48, coarser in Canada and Alaska). They read steep ground too gentle, so
// ground counts as steep from 25 degrees here. Against 5 m elevation data at 12 places in the western US that found 92% of the ground of 30 degrees or more.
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
// The ground in a box [south, west, north, east], with every tile it needs loaded: height(lat, lon) in meters. tile(x, y) gives a tile's 256 x 256 RGBA values.
export async function ground([s, w, n, e], tile = picture) {
  const [x0, y0] = pixel(n, w).map(v => Math.floor(v) >> 8), [x1, y1] = pixel(s, e).map(v => Math.floor(v) + 1 >> 8), T = new Map(), jobs = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) jobs.push(Promise.resolve(tile(x, y)).then(d => T.set(x + '/' + y, d)));
  await Promise.all(jobs);
  const at = (x, y) => { const d = T.get((x >> 8) + '/' + (y >> 8)), i = ((y & 255) * 256 + (x & 255)) * 4; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; };
  return (lat, lon) => { const [x, y] = pixel(lat, lon), a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; return (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v; };
}
export const REACH = .6, around = (line, km = REACH + .1) => { const a = line.map(p => p[0]), o = line.map(p => p[1]), d = km / 111.2, e = d / Math.cos(Math.max(...a.map(Math.abs)) * R); return [Math.min(...a) - d, Math.min(...o) - e, Math.max(...a) + d, Math.max(...o) + e]; };
// The slope at a point, over 40 m, and the side it faces over 80 m. Under 10 degrees it counts as flat, because which way it faces says little.
export function lie(height, lat, lon) {
  const g = m => { const s = m / 111200, e = s / Math.cos(lat * R); return [(height(lat + s, lon) - height(lat - s, lon)) / 2 / m, (height(lat, lon + e) - height(lat, lon - e)) / 2 / m]; }, deg = ([n, e]) => Math.atan(Math.hypot(n, e)) / R;
  const near = g(20), wide = g(40), slope = deg(near), way = Math.atan2(-wide[1], -wide[0]); return { lat, lon, z: height(lat, lon), slope, way, side: slope < 10 ? 'flat' : SIDES[Math.round(way / R / 45 + 8) % 8] };
}
// A point every 25 m along the line, each with its place in km.
export function walk(line, height) {
  const P = []; let km = 0;
  for (let i = 0; i < line.length - 1; i++) { const [a, b] = [line[i], line[i + 1]], d = apart(a, b), n = Math.max(1, Math.round(d / STEP)); for (let k = i ? 1 : 0; k <= n; k++) P.push({ ...lie(height, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n), km: km + d * k / n }); km += d; }
  return P;
}
// Snow differs most by the way a slope faces and by height, and it slides on steep ground. So this looks for steep ground the line crosses, and steep ground
// above it that faces it and could reach it: within 600 m, and at least 20 degrees up from the line. It sorts that by side and 250 m of height, and keeps the
// groups that touch the most of the line. A point stands for its group. Gives { picks: [{ lat, lon, z, slope, side, km, cross [km], under [km], rise [m], top }], steep [km], covered [km] }.
export const STEEP = 25;
export function choose(P, height, most = 5) {
  const G = new Map(), all = new Set(), group = c => { const k = c.side + Math.floor(c.z / 250); if (!G.has(k)) G.set(k, { cross: new Set(), under: new Set(), on: [], above: new Map(), rise: 0 }); return G.get(k); };
  P.forEach((p, i) => { if (p.slope >= STEEP) { const g = group(p); g.cross.add(i); g.on.push(i); all.add(i); } });
  const cell = .03 / 111.2, c = Math.cos(P[0].lat * R), n = Math.floor(REACH / .03), seen = new Map();
  P.forEach((p, i) => {
    if (i % 2) return; const a = Math.round(p.lat / cell), o = Math.round(p.lon / cell * c);
    for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
      const k = (a + y) * 1e7 + o + x; if (x * x + y * y > n * n || x * x + y * y < 2) continue;
      let q = seen.get(k); if (!q) { q = lie(height, (a + y) * cell, (o + x) * cell / c); seen.set(k, q); } if (q.slope < STEEP) continue;
      const north = (p.lat - q.lat) * 111200, east = (p.lon - q.lon) * 111200 * c, d = Math.hypot(north, east), rise = q.z - p.z; if (rise < d * .364) continue;
      if (Math.cos(q.way - Math.atan2(east, north)) < .5) continue;
      if ([.25, .5, .75].some(t => height(q.lat + (p.lat - q.lat) * t, q.lon + (p.lon - q.lon) * t) > q.z)) continue; // a ridge in between
      const g = group(q); for (const j of [i, i + 1]) if (j < P.length) { g.under.add(j); all.add(j); } g.rise = Math.max(g.rise, rise); const h = g.above.get(k) ?? { q, n: 0, i }; h.n++; g.above.set(k, h);
    }
  });
  const km = s => s.size * STEP, picks = [], got = new Set(), good = s => -Math.abs(Math.min(s, 45) - 38);
  const sorted = [...G.values()].map(g => ({ ...g, score: km(new Set([...g.cross, ...g.under])) + km(g.cross) / 2 })).filter(g => g.score >= .05).sort((a, b) => b.score - a.score);
  for (const g of sorted) {
    let at, i; if (g.on.length) { i = g.on.reduce((a, b) => good(P[b].slope) > good(P[a].slope) ? b : a); at = P[i]; } else { const b = [...g.above.values()].reduce((a, b) => b.n * 10 + good(b.q.slope) > a.n * 10 + good(a.q.slope) ? b : a); at = b.q; i = b.i; }
    if (picks.length >= most || picks.some(p => p.side === at.side && Math.abs(p.z - at.z) < 150)) continue;
    for (const j of [...g.cross, ...g.under]) got.add(j); picks.push({ lat: at.lat, lon: at.lon, z: at.z, slope: at.slope, side: at.side, km: P[i].km, cross: km(g.cross), under: km(g.under), rise: g.rise });
  }
  // The highest part of the line, where most snow falls, when nothing above stands for it
  const t = P.reduce((a, b) => b.z > a.z ? b : a); if (picks.length < most && !picks.some(p => Math.abs(p.z - t.z) < 150)) picks.push({ lat: t.lat, lon: t.lon, z: t.z, slope: t.slope, side: t.side, km: t.km, cross: 0, under: 0, rise: 0, top: true });
  return { picks: picks.sort((a, b) => a.km - b.km), steep: km(all), covered: km(got) };
}
// Climbed and dropped, ignoring ripples under 5 m that come from the map and not the ground.
export function climb(P) { let up = 0, down = 0, at = P[0].z; for (const { z } of P) { if (z - at > 5) { up += z - at; at = z; } else if (at - z > 5) { down += at - z; at = z; } } return { up, down }; }
