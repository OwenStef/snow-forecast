// Runs and lifts of every ski area, from OpenSkiMap's open files, into public/runs/ID.json. Run it by hand each fall:
//   curl -O https://tiles.openskimap.org/geojson/ski_areas.geojson   (and lifts.geojson and runs.geojson, about 1 GB in all)
//   node trails.mjs FOLDER        with the folder that holds the three files
// The data is © OpenStreetMap contributors under the ODbL, and so are the files made here: public/runs/LICENSE.md.
import { createReadStream, mkdirSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';
import { REGIONS } from './places.mjs';

// Ski areas that OpenSkiMap keeps under other names or in several parts. All of them are matched by the start of a name.
export const PARTS = {
  'palisades-tahoe': ['Palisades Tahoe'], // the page covers both sides, joined by the gondola
  'snoqualmie': ['Three Summits', 'Summit West'], 'big-bear-mountain': ['Bear Mountain', 'Snow Summit'], 'sun-valley': ['Sun Valley - '], 'loveland': ['Loveland Basin', 'Loveland Valley'],
  'shiga-kogen': ['志賀高原', '熊の湯', '横手山', '渋峠'], 'hakuba-goryu-and-47': ['白馬五竜', '白馬47'], 'myoko-akakura': ['赤倉観光', '赤倉温泉'], 'kagura': ['かぐら', '田代', 'みつまた'], 'hakkoda': ['八甲田'],
  'chamonix': ['Les Grands Montets', 'Brévent', 'Le Tour', 'Domaine de Balme', 'Balme'], 'val-thorens': ['Val Thorens - Orelle'], 'megeve': ['Megève'],
  'st-moritz': ['Corviglia', 'Corvatsch'], 'davos-klosters': ['Parsenn', 'Schatzalp', 'Jakobshorn', 'Rinerhorn', 'Madrisa', 'Pischa'], 'andermatt': ['Gemsstock', 'Skiarena Andermatt'],
  'stubai-glacier': ['Stubaier Gletscher'], 'bad-gastein': ['Ski Gastein', 'Graukogel', 'Sportgastein'], 'schladming': ['4-Berge'],
  'royal-gorge': [], 'truckee': [], 'dartmouth-skiway': [], // cross-country, a town, and one missing there
};
// Names for several ski areas on one ticket, which would bring in the neighbors
const JOINT = /^(Dolomiti Superski|Ski amadé|Les Trois Vallées|Paradiski|Les Portes du Soleil|Ski Arlberg|Evasion Mont)/;

const flat = c => typeof c[0] === 'number' ? [c] : c.flatMap(flat);
const km = ([a, b], [c, d]) => 111.2 * Math.hypot(b - d, (a - c) * Math.cos(b * Math.PI / 180));
const words = s => new Set((s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(w => !/^(ski|resort|area|mountain|mt|mount|the|and|of|snow|park)$/.test(w)));
async function* features(file) { for await (const l of createInterface({ input: createReadStream(file) })) { if (l.startsWith('{"geometry"')) yield JSON.parse(l.replace(/,\s*$/, '')); } }

// Which of OpenSkiMap's ski areas stand for one of ours: the nearest, with a shared name or many runs counting in its favor
export function choose(place, areas) {
  const at = [place.lon, place.lat], near = areas.map(a => ({ ...a, far: Math.min(...a.points.map(p => km(p, at))) })).filter(a => a.far < 9 && !JOINT.test(a.name));
  if (PARTS[place.id]) return near.filter(a => PARTS[place.id].some(n => a.name.startsWith(n)));
  const own = words(place.name), score = a => a.far - 3 * [...words(a.name)].filter(w => own.has(w)).length - (a.inside(at) ? 2 : 0) - Math.min(3, a.runs / 20);
  return near.filter(a => a.runs).sort((a, b) => score(a) - score(b)).slice(0, 1);
}

// Points that change a line by less than about 3 m are left out
export function thin(p, tol = 3) {
  if (p.length < 3) return p; const k = Math.cos(p[0][1] * Math.PI / 180) * 111200, [a, b] = [p[0], p.at(-1)], x = (b[0] - a[0]) * k, y = (b[1] - a[1]) * 111200, n = x * x + y * y; let far = 0, at = 0;
  for (let i = 1; i < p.length - 1; i++) { const u = (p[i][0] - a[0]) * k, v = (p[i][1] - a[1]) * 111200, t = n ? Math.max(0, Math.min(1, (u * x + v * y) / n)) : 0, d = Math.hypot(u - t * x, v - t * y); if (d > far) { far = d; at = i; } }
  return far <= tol ? [a, b] : [...thin(p.slice(0, at + 1), tol).slice(0, -1), ...thin(p.slice(at), tol)];
}
// Whole numbers of 0.00001 degree: the first point, then each step from the one before. lat first.
export const pack = p => { let a = 0, b = 0; return p.flatMap(([lon, lat]) => { const y = Math.round(lat * 1e5), x = Math.round(lon * 1e5), o = [y - a, x - b]; a = y; b = x; return o; }); };
const lines = g => ({ LineString: [g.coordinates], MultiLineString: g.coordinates, Polygon: [g.coordinates[0]], MultiPolygon: g.coordinates.map(r => r[0]) })[g.type] ?? [];
// The side most of a run faces, 0 to 7 from north round by east: the way from its highest point to its lowest
const down = q => { const P = q.filter(p => p[2] != null); if (P.length < 2) return null; const a = P.reduce((x, y) => y[2] > x[2] ? y : x), b = P.reduce((x, y) => y[2] < x[2] ? y : x); return a[2] - b[2] < 15 ? null : Math.round(Math.atan2((b[0] - a[0]) * Math.cos(a[1] * Math.PI / 180), b[1] - a[1]) / Math.PI * 4 + 8) % 8; };
const drop = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && v !== ''));

async function main(from) {
  const areas = [];
  for await (const { geometry, properties: p } of features(`${from}/ski_areas.geojson`)) {
    if (!p.activities.includes('downhill') || p.status !== 'operating') continue; const points = flat(geometry.coordinates), X = points.map(q => q[0]), Y = points.map(q => q[1]), box = [Math.min(...X) - .004, Math.min(...Y) - .004, Math.max(...X) + .004, Math.max(...Y) + .004];
    areas.push({ id: p.id, name: p.name ?? '', points, runs: Object.values(p.statistics?.runs?.byActivity?.downhill?.byDifficulty ?? {}).reduce((a, b) => a + b.count, 0), inside: ([x, y]) => x >= box[0] && x <= box[2] && y >= box[1] && y <= box[3] });
  }
  const places = REGIONS.filter(g => !g.touring).flatMap(g => g.resorts), out = {}, by = {};
  for (const r of places) { const a = choose(r, areas.filter(a => Math.abs(a.points[0][1] - r.lat) < .4 && Math.abs(a.points[0][0] - r.lon) < .6)); if (!a.length) { console.log('none:', r.id); continue; } out[r.id] = { from: a.map(x => x.name), runs: [], lifts: [] }; for (const x of a) (by[x.id] ??= []).push(r.id); }
  const add = (kind, p, make) => { for (const id of new Set(p.skiAreas.flatMap(a => by[a.properties.id] ?? []))) out[id][kind].push(make()); };
  for await (const { geometry: g, properties: p } of features(`${from}/lifts.geojson`)) if (p.status === 'operating') { const z = flat(g.coordinates).map(q => q[2]).filter(v => v != null); add('lifts', p, () => drop({ id: p.id, name: p.name, ref: p.ref, type: p.liftType, low: z.length ? Math.round(Math.min(...z)) : null, high: z.length ? Math.round(Math.max(...z)) : null, at: lines(g).map(l => pack(thin(l))) })); }
  for await (const { geometry: g, properties: p } of features(`${from}/runs.geojson`)) if (p.status === 'operating' && p.uses.some(u => u === 'downhill' || u === 'snow_park')) { const z = flat(g.coordinates).map(q => q[2]).filter(v => v != null);
    add('runs', p, () => drop({ id: p.id, name: p.name, ref: p.ref, level: p.difficulty, rules: p.difficultyConvention, groom: p.grooming, park: p.uses.includes('snow_park') ? 1 : null, gladed: p.gladed ? 1 : null, way: down(flat(g.coordinates)), area: /Polygon/.test(g.type) ? 1 : null, low: z.length ? Math.round(Math.min(...z)) : null, high: z.length ? Math.round(Math.max(...z)) : null, at: lines(g).map(l => pack(thin(l))) })); }
  const dir = fileURLToPath(new URL('public/runs/', import.meta.url)); mkdirSync(dir, { recursive: true }); let bytes = 0;
  for (const [id, d] of Object.entries(out)) { const s = JSON.stringify({ from: d.from, read: new Date().toISOString().slice(0, 10), lifts: d.lifts, runs: d.runs }); bytes += s.length; writeFileSync(dir + id + '.json', s); if (d.runs.length < 12 || d.from.length > 1) console.log(id, d.from.join(' + '), d.runs.length, d.lifts.length); }
  writeFileSync(dir + 'index.json', JSON.stringify(Object.keys(out).sort())); console.log(Object.keys(out).length, 'ski areas', Math.round(bytes / 1e6 * 10) / 10, 'MB');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main(process.argv[2] ?? '.');
