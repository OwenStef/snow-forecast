// The files behind the region maps and trail maps, and the sums that make them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { REGIONS } from './places.mjs';
import { choose, pack, thin } from './trails.mjs';
import { match, relief, short, sign, unpack } from './public/trail-map.mjs';
import { camera, flat, front } from './public/scene.mjs';
import './public/extras.js';
const file = f => readFile(new URL('public/' + f, import.meta.url)), json = async f => JSON.parse(await file(f)), OURS = REGIONS.filter(g => !g.touring);

test('every ski area has its runs, close to where we forecast, or is on the list without', async () => {
  const none = JSON.parse((await readFile(new URL('public/index.html', import.meta.url), 'utf8')).match(/NO_RUNS=(\[.*?\])/)[1].replaceAll("'", '"')), have = await json('runs/index.json');
  assert.deepEqual(OURS.flatMap(g => g.resorts.map(r => r.id)).filter(id => !none.includes(id)).sort(), have);
  assert.deepEqual((await readdir(new URL('public/runs/', import.meta.url))).filter(f => f.endsWith('.json') && f !== 'index.json').map(f => f.slice(0, -5)).sort(), have);
  for (const r of OURS.flatMap(g => g.resorts).filter(r => have.includes(r.id))) {
    const f = await json(`runs/${r.id}.json`), P = [...f.runs, ...f.lifts].flatMap(x => x.at.flatMap(unpack)); assert.ok(f.lifts.length && f.runs.length, r.id);
    const far = Math.min(...P.map(([a, o]) => Math.hypot(a - r.lat, (o - r.lon) * Math.cos(r.lat * Math.PI / 180)) * 111)); assert.ok(far < 6, `${r.id} is ${far.toFixed(1)} km from its runs`);
  }
});
test('every trail map has its forest, and all its runs are inside', async () => {
  const boxes = await json('trees/boxes.json'); for (const id of await json('runs/index.json')) { const [x, y, s] = boxes[id] ?? []; assert.ok(s, `${id} has no trees. Run trees.py ${id}`); await file(`trees/${id}.webp`); const f = await json(`runs/${id}.json`); for (const p of [...f.runs, ...f.lifts].flatMap(r => r.at.flatMap(unpack))) { const [a, b] = flat(p); assert.ok(a > x && a < x + s && b > y && b < y + s, id); } }
});
test('the picture of a mountain is seen from the side its runs are on', () => {
  const up = (x, y) => 1500 - Math.abs(y), runs = Array.from({ length: 40 }, (_, i) => [i * 20 - 400, 100 + i * 25, 1400 - i * 25]), a = front(runs, [0, 1], up, 6000); assert.ok(Math.cos(a) < -.8, 'the runs are on the north side, so it looks south');
  const c = camera({ yaw: a, tip: .6, far: 9000, at: [0, 0, 0], wide: 400, high: 400 }), [x, y] = c.see([0, 0, 0]); assert.ok(Math.abs(x - 200) < 1e-6 && Math.abs(y - 200) < 1e-6); assert.ok(c.see([0, 0, 500])[1] < 200); assert.ok(c.see([-500, 0, 0])[0] > 200, 'west is on the right when looking south');
});
test('every region has its ground, and all its ski areas are on it', async () => {
  for (const g of OURS) {
    const d = await json(`ground/${g.id}.json`), [w, n, e, s] = d.box; await file(`ground/${g.id}.webp`); await file(`ground/${g.id}-h.webp`); assert.ok(d.high > d.low && d.water && d.roads.length === 3, g.id);
    for (const r of g.resorts) { const x = (r.lon + 180) / 360, y = .5 - Math.log(Math.tan(Math.PI / 4 + r.lat * Math.PI / 360)) / 2 / Math.PI; assert.ok(x > w && x < e && y > n && y < s, `${r.id} is off the map. Run ground.py ${g.id}`); }
  }
});
test('every lift with a chance of a hold is on its trail map, once or in parts of one name', async () => {
  for (const [id, c] of Object.entries(Extras.CHANCE)) { const f = await json(`runs/${id}.json`); for (const n of Object.values(c.lifts).flatMap(Object.keys)) assert.ok(f.lifts.some(l => match([[n, 1]], l)), `${id}: ${n}`); }
  assert.equal(match([['Funitel', 1]], { name: 'Gold Coast Express' }), null);
});
test('lines keep their shape in the files, and colors follow the signs of the country', () => {
  const line = [[-120, 39], [-119.999, 39.00001], [-119.998, 39], [-119.99, 39.01]]; assert.deepEqual(thin(line), [line[0], line[2], line[3]]);
  assert.deepEqual(unpack(pack(line)), line.map(([o, a]) => [a, o]));
  assert.deepEqual([['north_america', 'easy'], ['europe', 'easy'], ['japan', 'intermediate'], ['north_america', 'expert'], ['europe', null]].map(([rules, level]) => sign({ rules, level })[0]), ['Green', 'Blue', 'Red', 'Double black', 'No rating on the map']);
});
test('names in two scripts show the one in our letters', () => {
  assert.deepEqual(['花園第2クワッド, Hanazono Quad #2', 'Brévent', '蔵王', 'Big Red Express, Tseqwtsíqwa Q̓ilq̓'].map(short), ['Hanazono Quad #2', 'Brévent', '蔵王', 'Big Red Express']);
});
test('a ticket for many ski areas never stands for one of them', () => {
  const area = (name, runs) => ({ name, runs, points: [[11.8, 46.55]], inside: () => true }); assert.equal(choose({ id: 'x', name: 'Alta Badia', lat: 46.55, lon: 11.8 }, [area('Dolomiti Superski', 1798), area('Alta Badia', 223)])[0].name, 'Alta Badia');
});
test('the ground is lit from the northwest and takes a color only where it should', () => {
  globalThis.ImageData ??= class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } };
  const at = (x, y) => 2000 + 4 * Math.min(x, 32 - x), p = relief(at, 10, 32, { tint: ft => ft < 6700 ? [47, 146, 110, .7] : null }).data, px = (x, y) => [...p.slice((y * 32 + x) * 4, (y * 32 + x) * 4 + 3)];
  const plain = relief(at, 10, 32, {}).data; assert.ok(plain[(16 * 32 + 5) * 4] > plain[(16 * 32 + 27) * 4]); assert.ok(px(2, 16)[1] > px(2, 16)[0] + 30); assert.ok(Math.abs(px(14, 16)[1] - px(14, 16)[0]) < 5);
});
