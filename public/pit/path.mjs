// A route on the ground: heights along a line and around it, and the few points where modeling the snow says the most.
// Heights come from terrain.mjs. They still read steep ground too gentle, so ground counts as steep from 25 degrees here. README has the checks.
import { ground, SLOPE, WAY } from './terrain.mjs';
export { ground };
export const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
export const LONGEST = 16, STEP = .025;
const R = Math.PI / 180;
export const apart = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos((a[0] + b[0]) / 2 * R));
export const length = line => line.slice(1).reduce((n, p, i) => n + apart(line[i], p), 0);

export const REACH = .6, around = (line, km = REACH + .1) => { const a = line.map(p => p[0]), o = line.map(p => p[1]), d = km / 111.2, e = d / Math.cos(Math.max(...a.map(Math.abs)) * R); return [Math.min(...a) - d, Math.min(...o) - e, Math.max(...a) + d, Math.max(...o) + e]; };
// The slope at a point and the side it faces, over the widths terrain.mjs found best. Four heights each and not its fitted plane, because choose() asks at
// thousands of places. Under 10 degrees it counts as flat, because which way it faces says little.
export function lie(height, lat, lon) {
  const g = m => { const s = m / 111200, e = s / Math.cos(lat * R); return [(height(lat + s, lon) - height(lat - s, lon)) / 2 / m, (height(lat, lon + e) - height(lat, lon - e)) / 2 / m]; }, deg = ([n, e]) => Math.atan(Math.hypot(n, e)) / R;
  const near = g(SLOPE / 2), wide = g(WAY / 2), slope = deg(near), way = Math.atan2(-wide[1], -wide[0]); return { lat, lon, z: height(lat, lon), slope, way, side: slope < 10 ? 'flat' : SIDES[Math.round(way / R / 45 + 8) % 8] };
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
  const km = s => s.size * STEP, picks = [], got = new Set(), good = q => -Math.abs(Math.min(q.slope, 45) - 38) - Math.abs(q.z % 250 - 125) / 25; // near 38 degrees, and near the middle of its 250 m
  const sorted = [...G.values()].map(g => ({ ...g, score: km(new Set([...g.cross, ...g.under])) + km(g.cross) / 2 })).filter(g => g.score >= .05).sort((a, b) => b.score - a.score);
  for (const g of sorted) {
    let at, i; if (g.on.length) { i = g.on.reduce((a, b) => good(P[b]) > good(P[a]) ? b : a); at = P[i]; } else { const b = [...g.above.values()].reduce((a, b) => b.n * 10 + good(b.q) > a.n * 10 + good(a.q) ? b : a); at = b.q; i = b.i; }
    if (picks.length >= most || picks.some(p => p.side === at.side && Math.abs(p.z - at.z) < 150)) continue;
    for (const j of [...g.cross, ...g.under]) got.add(j); picks.push({ lat: at.lat, lon: at.lon, z: at.z, slope: at.slope, side: at.side, km: P[i].km, cross: km(g.cross), under: km(g.under), rise: g.rise });
  }
  // The highest part of the line, where most snow falls, when nothing above stands for it
  const t = P.reduce((a, b) => b.z > a.z ? b : a); if (picks.length < most && !picks.some(p => Math.abs(p.z - t.z) < 150)) picks.push({ lat: t.lat, lon: t.lon, z: t.z, slope: t.slope, side: t.side, km: t.km, cross: 0, under: 0, rise: 0, top: true });
  return { picks: picks.sort((a, b) => a.km - b.km), steep: km(all), covered: km(got) };
}
// Rare, long slides run farther than choose() looks. How much of the line, in km, has steep ground facing it within 1.5 km and at least 18 degrees up. Used
// only to say so: at 12 western places it was nearly the whole line, so picking points by it would say little about where to look. Every 100 m, on a 60 m grid.
export function longer(P, height) {
  const cell = .06 / 111.2, c = Math.cos(P[0].lat * R), n = 25, seen = new Map(); let hit = 0, all = 0;
  const reaches = p => {
    const a = Math.round(p.lat / cell), o = Math.round(p.lon / cell * c);
    for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
      if (x * x + y * y > n * n || !x && !y) continue; const k = (a + y) * 1e7 + o + x; let q = seen.get(k); if (!q) { q = lie(height, (a + y) * cell, (o + x) * cell / c); seen.set(k, q); } if (q.slope < STEEP) continue;
      const north = (p.lat - q.lat) * 111200, east = (p.lon - q.lon) * 111200 * c; if (q.z - p.z < Math.hypot(north, east) * .325 || Math.cos(q.way - Math.atan2(east, north)) < .5) continue;
      if (![.25, .5, .75].some(t => height(q.lat + (p.lat - q.lat) * t, q.lon + (p.lon - q.lon) * t) > q.z)) return true;
    }
    return false;
  };
  for (let i = 0; i < P.length; i += 4) { all++; if (P[i].slope >= STEEP || reaches(P[i])) hit++; } return hit / all * P.at(-1).km;
}
// Climbed and dropped, ignoring ripples under 5 m that come from the map and not the ground.
export function climb(P) { let up = 0, down = 0, at = P[0].z; for (const { z } of P) { if (z - at > 5) { up += z - at; at = z; } else if (at - z > 5) { down += at - z; at = z; } } return { up, down }; }
