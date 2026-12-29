import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { hand, grain, water, dense, form, rows } from './public/pit/profile.mjs'; import { forcing } from './public/pit/forcing.mjs'; import { point, Z, SIZE } from './public/pit/terrain.mjs'; import { ground, sky } from './public/pit/weather.mjs'; import { facing, SIDES as WAYS } from './public/pit/shade.mjs'; import { webp } from './public/pit/webp.mjs'; import { files, read, run, tilt } from './public/pit/model.mjs'; import { kind, layers, weak, stretch, deeper, KINDS } from './public/pit/layers.mjs'; import { observe } from './public/pit/observer.mjs'; import { order } from './public/pit/order.mjs'; import { place, here } from './public/pit/places.mjs'; import { clean, daysOld } from './public/pit/seen.mjs'; import { make, side, sides, problems } from './public/pit/view.mjs'; import { before, daily, surfaces, WEIGHTS } from './public/pit/surfaces.mjs';
const H = 36e5, DAY = 864e5, T0 = Date.UTC(2026, 9, 1);
// Sunny days, with a wet one every tenth day
const raw = days => { const n = days * 24, t = Array.from({ length: n }, (_, i) => T0 + i * H), wet = i => Math.floor(i / 24) % 10 === 5, sun = i => Math.max(0, Math.sin((i % 24 - 13) / 11 * Math.PI)); return { t, elev: 3000, ta: t.map((_, i) => -8 + 5 * sun(i)), td: t.map((_, i) => wet(i) ? -8.5 : -18), p: t.map((_, i) => wet(i) ? 1 : 0), sw: t.map((_, i) => (wet(i) ? 100 : 450) * sun(i)), cc: t.map((_, i) => wet(i) ? 100 : 5), vw: t.map(() => 3), dw: t.map(() => 270) }; };
const station = (days, gain) => { const out = {}; let fall = 0; for (let d = 0; d <= days; d++) { fall += gain(d); out[new Date(T0 + d * DAY).toISOString().slice(0, 10)] = { fall, water: fall, avg: 17.6 }; } return { km: 3, elev: 3000, days: out }; };
const sum = a => a.reduce((x, y) => x + y, 0), near = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} is not ${b}`);

test('the station decides how much snow falls, and the weather model decides when', () => {
  const w = raw(20), f = forcing(w, [station(20, d => d % 10 === 5 ? 2 : 0)], 3000, 0);
  near(sum(f.psum), 4 * 25.4, .1); assert.ok(f.psum.every((p, i) => !p || w.p[i]));
});
test('snow a station reports on a dry day waits for wet hours, and noise on dry days never becomes drizzle', () => {
  const late = forcing(raw(10), [station(10, d => d === 4 ? 1 : 0)], 3000, 0); near(sum(late.psum), 25.4, .1); assert.equal(sum(late.psum.slice(0, 5 * 24)), 0);
  const noise = forcing(raw(5), [station(5, () => .1)], 3000, 0); assert.equal(sum(noise.psum), 0);
});
test('without a station the weather model is used alone, and the air is colder higher up', () => {
  const f = forcing(raw(10), [], 4000, 0); near(sum(f.psum), 24, .01); near(f.ta[0] - raw(10).ta[0], -5, .01); assert.equal(f.used, 0);
});
test('grain codes become the classes people know', () => { assert.deepEqual([110, 220, 330, 450, 550, 660, 772, 750, 880, 990].map(kind), ['N', 'N', 'R', 'F', 'D', 'S', 'C', 'M', 'C', 'X']); });
test('layers are named the way an observer would, from what the model says about their grains', () => {
  const at = { lat: 39.7, lon: -105.9, elev: 3400, aspect: 0 }, make = (gs, sp, age, g) => { const n = 20, f = v => Array(n).fill(v); return { t: Date.UTC(2026, 0, 20), h: f(0).map((_, i) => 5 * (i + 1)), g: f(g), hard: f(-2), gs: f(gs), sp: f(sp), rho: f(260), T: f(-6), age: f(age) }; };
  const middle = p => observe(p, at).kinds.slice(8, 14).join(''); assert.match(middle(make(.4, .5, 15, 440)), /^R+$/); assert.match(middle(make(2, .05, 80, 440)), /^[FD]+$/);
  const p = make(1, .3, 30, 440); p.g[10] = 772; const k = observe(p, at).kinds; assert.equal(k.length, 20); assert.ok(k.every((c, i) => c !== 'C' || i === 10)); assert.ok(layers(p).every(l => k.includes(l.kind)));
  assert.equal(observe({ h: [] }, at).kinds, undefined); assert.ok(observe(make(1, .3, 30, 440), { ...at, lat: 61, lon: -149, aspect: null }).kinds.every(c => KINDS[c]));
});
test('the weak layers listed are old surfaces, dry and cold spells under a storm first, placed by the age of the snow', () => {
  // Snow for 20 days, 25 cold dry days, then a storm 3 days ago: the old surface under it is the first pick.
  const n = 48, on = f => Array.from({ length: n }, (_, i) => f(i)), days = { day: on(i => T0 + i * DAY), p: on(i => i < 20 ? .6 : i >= 45 ? 1.5 : 0), rain: on(() => 0), t: on(() => -9), hi: on(() => -4), lo: on(() => -16) };
  const p = { t: T0 + n * DAY, h: [40, 70, 75, 100], g: [440, 330, 550, 110, 0], hard: [3, 3, 1, 1], gs: [1, .5, 2, .5], sp: [.2, .6, .1, .5], rho: [250, 250, 220, 80], T: [-1, -2, -4, -8], age: [45, 35, 29, 2] }, L = layers(p), W = weak(p, days, 0, L);
  assert.deepEqual(L.map(l => [l.top, l.bottom, l.kind]), [[0, 25, 'N'], [25, 30, 'D'], [30, 60, 'R'], [60, 100, 'F']]);
  assert.equal(W[0].kind, 'D'); assert.equal(W[0].at, 25); assert.equal(W[0].dry, 25); assert.equal(W[0].buried, T0 + 45 * DAY); assert.deepEqual(Object.keys(W[0].air), ['mean', 'low', 'high', 'rain']); assert.ok(W[0].air.low <= W[0].air.mean && W[0].air.mean <= W[0].air.high); assert.ok(W.length <= 3); for (const a of W) for (const b of W) assert.ok(a === b || Math.abs(a.at - b.at) > 20);
  assert.equal(WEIGHTS.length, surfaces(days, 100)[0].x.length); assert.deepEqual(surfaces({ p: [], rain: [], t: [], hi: [], lo: [] }, 100), []); assert.deepEqual(layers({ h: [] }), []); assert.deepEqual(weak({ h: [] }, days, 0), []);
});
test('a storm that starts as rain and ends as snow puts its rain first, and days are summed in local time', () => {
  const w = raw(8), i5 = 5 * 24; w.ta = w.t.map((_, i) => i < i5 + 6 ? 1 : -5); w.sn = w.p.map((p, i) => i < i5 + 6 ? 0 : p); const f = forcing(w, [], 3000, 0), storm = f.ph.slice(i5, i5 + 24);
  assert.ok(storm[2] > .99 && storm[22] < .01, storm.join()); assert.ok(files({ lat: 1, lon: 1, elev: 1 }, f).out['/in/P.smet'].includes('TSG PSUM_PH\n')); assert.equal(forcing(raw(8), [], 3000, 0).ph, null);
  const d = daily(f, 0); assert.equal(d.day.length, 8); near(d.p[5] + d.rain[5], 2.4, .01); assert.ok(d.rain[5] > .1 && d.p[5] > .8); assert.equal(daily(f, -7).day[0], T0);
});
test('the model runs, gives sunny and shady slopes different snow, and reaches the last day', { timeout: 120000 }, async () => {
  const Snowpack = (await import('./public/pit/snowpack.mjs')).default, w = forcing(raw(45), [station(45, d => d % 10 === 5 ? 1.2 : 0)], 3000, 0);
  const { code, res } = await run(Snowpack, { lat: 40, lon: -106, elev: 3000 }, w, { slopes: [0, 180], start: 1 / 3 }), [flat, north, south] = [0, 1, 2].map(i => read(res[i]).at(-1));
  assert.equal(code, 0); for (const p of [flat, north, south]) { assert.ok(w.t.at(-1) - p.t < 2 * DAY); assert.ok(p.h.at(-1) > 15, `${p.h.at(-1)}`); assert.equal(p.g.length, p.h.length + 1); }
  const top = p => p.T.at(-1); assert.ok(top(north) < top(south), `${top(north)} ${top(south)}`); assert.ok(layers(north).some(l => 'FD'.includes(l.kind)));
});
test('its license and the way to rebuild it are kept beside it', () => { assert.match(readFileSync('public/pit/LICENSE-SNOWPACK.txt', 'utf8'), /LESSER GENERAL PUBLIC LICENSE/); const c = readFileSync('public/pit/SOURCE.md', 'utf8').match(/[0-9a-f]{40}/)[0]; assert.ok(readFileSync('snowpack/build.sh', 'utf8').includes(c)); assert.ok(files({ lat: 1, lon: 1, elev: 1 }, { t: [0], ta: [0], rh: [1], vw: [0], dw: [0], iswr: [0], ilwr: [0], psum: [0] }).out['/io.ini'].includes('NUMBER_SLOPES = 9')); });

test('sunny slopes run at half their steepness, on the side the sun is on', () => {
  assert.deepEqual([0, 45, 90, 135, 180, 225, 270, 315].map(z => tilt(40, z, 40)), [40, 40, 40, 20, 20, 20, 40, 40]); assert.deepEqual([0, 45, 135, 180, 315].map(z => tilt(40, z, -40)), [20, 20, 40, 40, 20]);
  const { out } = files({ lat: 40, lon: -106, elev: 3000 }, forcing(raw(3), [], 3000, 0), { angle: 40 }); assert.match(out['/in/P1.sno'], /SlopeAngle = 40\n/); assert.match(out['/in/P5.sno'], /SlopeAngle = 20\n/); assert.match(out['/in/P.sno'], /SlopeAngle = 0\n/);
});
test('thin snow is stretched, deep snow is left alone, and more snow never comes out thinner', () => {
  assert.equal(stretch(5), 1); near(stretch(40), 1.35, .001); assert.equal(stretch(150), 1); for (let h = 1; h < 300; h++) assert.ok((h + 1) * stretch(h + 1) > h * stretch(h));
  assert.deepEqual(deeper([{ top: 0, bottom: 10, kind: 'N' }, { at: 10, top: 10, bottom: 20 }], 1.2), [{ top: 0, bottom: 12, kind: 'N' }, { at: 12, top: 12, bottom: 24 }]);
});
test('the map and the pit page offer the same places', () => {
  const canPit = Function('return ' + readFileSync('public/maps.js', 'utf8').match(/const canPit = (.+);/)[1])();
  for (let lat = -58.25; lat < 73; lat += .5) for (let lng = -179.75; lng < 180; lng += .5) assert.equal(canPit({ lat, lng }), !!place(lat, lng), `${lat}, ${lng}`);
  const at = { us: [39.68, -105.88], interior: [51.25, -117.9], rockies: [51.4, -116.2], coast: [50.06, -122.9], alaska: [61.1, -149.7], nordic: [63.4, 13.1], south: [-43.5, 170.9] }; for (const [k, p] of Object.entries(at)) assert.equal(place(...p), k);
  assert.equal(place(58.3, -134.4), 'alaska'); assert.equal(here('us'), ''); for (const p of [[-36.4, 148.3], [-33.4, -70.3], [68.4, 18.1], [46.5, 8], [45.9, 6.9], [47.1, 11.3], [44.3, 6.6], [49.2, 20.1], [42.6, 1.5]]) assert.ok(place(...p)); for (const p of [[43.2, -4.8], [44.2, 10.7], [45, 9], [45.4, 14.5], [65.5, -19], [36.7, 137.8]]) assert.equal(place(...p), null);
  assert.match(here('nordic'), /no better than a guess/); assert.match(here('alps'), /on 149 real pits/); assert.doesNotMatch(here('tatras'), /no better than a guess/); assert.doesNotMatch(here('alaska'), /no better than a guess/); assert.doesNotMatch(here('rockies', 51), /this far north/); assert.match(here('rockies', 52.9), /this far north/);
});
test('the pit page reads the center’s problems through avalanche.js, at the version the site uses', () => {
  const v = f => readFileSync(f, 'utf8').match(/avalanche\.js\?v=\d+/)[0]; assert.equal(v('public/pit/index.html'), v('public/index.html'));
});
test('what a skier adds is cleaned, whatever it came from', () => {
  for (const x of [null, 5, 'x', [], { sides: [] }, { sides: { N: null } }, { sides: { N: { on: 'soon', depth: 5 } } }, { sides: { N: { on: '2026-12-28' } } }]) assert.deepEqual(clean(x), { v: 1, sides: {} });
  const layer = at => ({ at, kind: 'constructor', test: 'x'.repeat(99) }), e = clean({ sides: { N: { on: '2026-12-28', depth: '40', wind: 'toString', signs: ['whumpf', '<b>'], note: ' hi ', extra: 1, layers: [layer(50), layer(-1), layer(1e9), layer(20), layer(30), layer(40), layer(45)] }, Z: { on: '2026-12-28', note: 'x' } } }).sides;
  assert.deepEqual(Object.keys(e), ['N']); assert.deepEqual(Object.keys(e.N).sort(), ['layers', 'note', 'on', 'signs']); assert.deepEqual(e.N.signs, ['whumpf']); assert.deepEqual(e.N.layers.map(l => l.at), [20, 30, 40, 50]); assert.equal(e.N.layers[0].kind, undefined); assert.equal(e.N.layers[0].test.length, 40); assert.deepEqual(clean({ sides: e }).sides, e);
});
test('a report is plain data for all aspects or a few, and draws the same after it is stored', () => {
  const f = v => Array(20).fill(v), t = Date.now(), p = { t, h: f(0).map((_, i) => 5 * (i + 1)), g: f(440), hard: f(2), gs: f(1), sp: f(.2), rho: f(250), T: f(-5), age: f(0).map((_, i) => 60 - 3 * i) }, days = { day: [], p: [], rain: [], t: [], hi: [], lo: [] };
  const on = new Date(t - new Date(t).getTimezoneOffset() * 6e4).toISOString().slice(0, 10), r = make({ flat: p, NE: p }, { lat: 40, lon: -106, elev: 3000, angle: 35, side: 'NE', place: 'us', stations: [], map: null, days, tz: -7, seen: clean({ sides: { NE: { on, layers: [{ at: 30, kind: 'F' }], note: '<img>' } } }) }), back = JSON.parse(JSON.stringify(r));
  assert.equal(side(back, 'NE'), side(r, 'NE')); assert.match(side(r, 'NE'), /You: 12″, facets|You: 30 cm, facets/); assert.match(side(r, 'NE'), /&#60;img/); assert.doesNotMatch(side(r, 'flat'), /You/); assert.equal(sides(r).match(/data-side/g).length, 1); assert.equal(problems(r), '');
  back.seen.sides.NE.on = new Date(t - 9 * DAY).toISOString().slice(0, 10); assert.ok(daysOld(back.seen.sides.NE.on, t) >= 8); assert.doesNotMatch(side(back, 'NE'), /You: /); assert.match(side(back, 'NE'), /buried these layers deeper/);
  assert.match(problems({ made: t, problems: { center: 'A', link: 'javascript:1', list: [{ name: 'Wind Slab', likely: 'likely', where: [['Above treeline', ['N', 'NE']]] }] } }), /Wind Slab.*Above treeline: N, NE/); assert.doesNotMatch(problems({ made: t, problems: { center: 'A', link: 'javascript:1', list: [{ name: 'x', where: [] }] } }), /href/);
});

test('the map colors each slope by the way it faces, and flat ground not at all', () => {
  [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]].forEach(([e, s], i) => { const o = facing((x, y) => (e * x + s * y) * 4, 7, 32); assert.ok(o.every(v => v === i), `${WAYS[i][1]} came out as ${o[0]}`); });
  assert.ok(facing((x, y) => x * .3, 7, 32).every(v => v === 255)); // 2.5 degrees
  assert.equal(new Set(WAYS.map(w => w[2])).size, 8);
});
// Tiles of a made-up slope: height rises north and east by so many meters per meter, near 40 N, 106 W
const tiles = (north, east, { missing = false } = {}) => async (z, x, y) => {
  if (missing && z === Z) return null;
  const d = new Uint8ClampedArray(SIZE * SIZE * 4), n = SIZE * 2 ** z, M = 111195, c = Math.cos(40 * Math.PI / 180);
  for (let j = 0; j < SIZE; j++) { const lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y * SIZE + j + .5) / n))) * 180 / Math.PI; for (let i = 0; i < SIZE; i++) { const lon = (x * SIZE + i + .5) / n * 360 - 180, h = Math.round((3000 + (lat - 40) * M * north + (lon + 106) * M * c * east + 32768) * 256), k = (j * SIZE + i) * 4; d[k] = (h >> 16); d[k + 1] = h >> 8 & 255; d[k + 2] = h & 255; } }
  return d;
};
test('the ground gives height, steepness and the way it faces, across tile edges and from the coarser map', async () => {
  for (const [n, e, aspect] of [[-.7, 0, 0], [0, -.7, 90], [.7, 0, 180], [0, .7, 270], [-.5, .5, 315]]) for (const missing of [false, true]) {
    const g = await point(40, -106, tiles(n, e, { missing })); near(g.elev, 3000, .5); near(g.slope, Math.atan(Math.hypot(n, e)) * 180 / Math.PI, .3); near(Math.abs((g.aspect - aspect + 180) % 360 - 180), 0, .3); assert.equal(g.fine, !missing);
  }
  // The corner where four tiles meet, both ways
  const m = 2 ** Z, x = Math.floor(74 / 360 * m), lon = x / m * 360 - 180, y = Math.round((.5 - Math.asinh(Math.tan(40 * Math.PI / 180)) / 2 / Math.PI) * m), lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * y / m))) * 180 / Math.PI;
  for (const missing of [false, true]) { const asked = new Set(), t = tiles(-.7, 0, { missing }), g = await point(lat, lon, (...a) => { asked.add(a.join()); return t(...a); }); near(g.slope, 35, .5); assert.ok([...asked].filter(k => k.startsWith(Z)).length === 4, [...asked].join(' ')); }
});
test('a map that does not answer gives the old 90 m grid', async () => {
  await assert.rejects(point(40, -106, async () => null), /no map/);
  const was = globalThis.fetch; globalThis.fetch = async u => { assert.match(String(u), /elevation\?/); return { ok: true, json: async () => ({ elevation: [3000, 2937, 3063, 3000, 3000] }) }; };
  try { const g = await ground(40, -106, async () => { throw new Error('off'); }); assert.equal(g.elev, 3000); near(g.slope, 35, .1); near(g.aspect, 0, .1); } finally { globalThis.fetch = was; }
});
test('an overcast sky gives the snow less heat in the western US, interior British Columbia and the Canadian Rockies, and the same as before elsewhere', () => {
  const w = raw(5); w.cc = w.cc.map(() => 100); const [us, alps] = [[40, -106], [47, 11]].map(p => forcing(w, [], 3000, 0, sky(...p)).ilwr[50]);
  for (const p of [[51.3, -117.5], [51.2, -115.6]]) assert.deepEqual(sky(...p), sky(40, -106)); for (const p of [[50.1, -122.9], [61.1, -149.7], [63.4, 13.1], [0, 0]]) assert.deepEqual(sky(...p), {});
  assert.ok(us < alps); near(us / alps, .88 / .976, .001); w.cc = w.cc.map(() => 0); assert.equal(forcing(w, [], 3000, 0, sky(40, -106)).ilwr[50], forcing(w, [], 3000, 0).ilwr[50]);
});
test('a thick block of model crust becomes one thin, hard crust', () => {
  const n = 60, f = v => Array(n).fill(v), p = { t: Date.UTC(2026, 0, 20), h: f(0).map((_, i) => 2 * (i + 1)), g: f(330), hard: f(-3), gs: f(.6), sp: f(.8), rho: f(260), T: f(-3), age: f(0).map((_, i) => 60 - i) };
  for (let i = 10; i < 40; i++) { p.g[i] = 772; p.hard[i] = -5; p.rho[i] = 400; p.gs[i] = 1.2; }
  observe(p, { lat: 44, lon: -115.7, elev: 2300, aspect: 180 }); const C = p.kinds.flatMap((k, i) => k === 'C' ? [i] : []);
  assert.equal(C.length, 2, 'two layers of 2 cm'); assert.equal(C[1] - C[0], 1); assert.ok(C.every(i => i >= 10 && i < 40 && p.hard[i] >= 3.5)); assert.ok(p.kinds.every(k => KINDS[k]) && p.hard.every(Number.isFinite));
});
test('a weak layer says when it was buried and the weather before that, and an old saved report still opens', () => {
  const days = { rain: [0, 0, .3, 0, 0], t: [-9, -8, -7, -6, 5], hi: [-2, -3, -4, 1, 9], lo: [-20, -12, -11, -10, 0] };
  assert.deepEqual(before(days, 4, 3), { mean: -7, low: -12, high: 1, rain: .3 }); assert.equal(before(days, 1, 0).low, -20); assert.equal(before(days, 2, 9).low, -20);
  const w = { top: 20, bottom: 40, kind: 'F', hard: 1, size: 1.5, at: 30, buried: Date.UTC(2026, 11, 18, 7) }, say = more => side({ t: Date.UTC(2026, 11, 28), made: Date.UTC(2026, 11, 28), angle: 35, sides: { N: { depth: 60, layers: [{ top: 0, bottom: 60, kind: 'F', hard: 1, size: 1 }], weak: [{ ...w, ...more }] } } }, 'N');
  assert.match(say({ dry: 9, air: { mean: -8, low: -20, high: 1, rain: .3 } }), /buried about Dec 18, after 9 cold days with little or no snow, −4°F to 34°F, with some rain\./);
  assert.match(say({ dry: 0, air: { mean: -2, low: -4, high: 0, rain: 0 } }), /buried about Dec 18, between storms, 25°F to 32°F\./); assert.match(say({ dry: 9 }), /buried about Dec 18, after 9 days with little or no snow\./);
});
test('layers are named together: no week-old new snow under a crust, facets beside it, no depth hoar on facets', () => {
  // Six layers of 5 cm from the ground up. Each has a slight lead for a name that does not fit its neighbors.
  const row = o => [...'NRXFDSCM'].map(c => o[c] ?? .01), top = [25, 20, 15, 10, 5, 0], bot = [30, 25, 20, 15, 10, 5], odds = [row({ F: .4, D: .35 }), row({ D: .4, F: .38 }), row({ R: .4, F: .35 }), row({ N: .8, F: .1, R: .05 }), row({ C: 1 }), row({ N: .9 })];
  const run = age => { const k = ['F', 'D', 'R', 'N', 'C', 'N']; order(k, odds, top, bot, age); return k.join(''); };
  assert.match(run([60, 50, 30, 8, 6, 1]), /^[FD]+F+CN$/); assert.doesNotMatch(run([60, 50, 30, 8, 6, 1]), /FD/); // the ground comes first, so FD is depth hoar on facets
  assert.equal(run([60, 50, 30, 2, 1.5, 1])[3], 'N', 'snow two days old can still be new under a crust');
  const one = ['N']; order(one, [row({ F: .6, N: .3 })], [0], [10], [1]); assert.deepEqual(one, ['F']);
});
test('a weak layer at a crust, or at the bottom of new snow, is described by the facets beside it', () => {
  const d = { day: [], p: [], rain: [], t: [], hi: [], lo: [] }; for (let i = 0; i < 80; i++) { d.day.push(T0 + i * DAY); d.p.push(i < 20 || i === 45 || i === 70 ? 1 : 0); d.rain.push(0); d.t.push(-9); d.hi.push(-4); d.lo.push(-16); }
  const at = (depth, g) => weak({ t: T0 + 80 * DAY, h: [40, 60, 80, 110], g, hard: [3, 2, 4, 1], gs: [1, 1, 1, .5], sp: [.5, .5, .5, .5], rho: [250, 250, 200, 200], T: [-1, -2, -4, -8], age: [70, 62, 34.5, 9] }, d, 0).find(l => l.at === depth).kind;
  assert.equal(at(50, [330, 450, 772, 110]), 'F'); assert.equal(at(30, [330, 450, 772, 110]), 'F', 'facets under the crust'); assert.equal(at(30, [330, 450, 330, 110]), 'R', 'facets 20 cm away');
});
test('old surfaces close together count as one weak zone', () => {
  // Storms on days 45 and 49 bury surfaces 5 cm apart. The best surface alone scores 1, and a neighbor adds to that.
  const make = storms => { const d = { day: [], p: [], rain: [], t: [], hi: [], lo: [] }; for (let i = 0; i < 80; i++) { d.day.push(T0 + i * DAY); d.p.push(i < 20 || storms.includes(i) ? 1 : 0); d.rain.push(0); d.t.push(-9); d.hi.push(-4); d.lo.push(-16); } return d; };
  const p = { t: T0 + 80 * DAY, h: [50, 55, 60, 80, 110], g: [330, 330, 330, 330, 110], hard: [3, 3, 3, 3, 1], gs: [1, 1, 1, 1, .5], sp: [.5, .5, .5, .5, .5], rho: [250, 250, 250, 200, 80], T: [-1, -2, -4, -8, -9], age: [62, 34.5, 30.5, 9.5, 2] };
  const best = d => Math.max(...weak(p, d, 0).map(l => l.score)); assert.ok(best(make([45, 49])) > 1.01);
});
test('coarse grains under light snow move an old surface up, and the drawn grain size does not change that', () => {
  const d = { day: [], p: [], rain: [], t: [], hi: [], lo: [] }; for (let i = 0; i < 80; i++) { d.day.push(T0 + i * DAY); d.p.push(i < 20 || i === 45 || i === 70 ? 1 : 0); d.rain.push(0); d.t.push(-9); d.hi.push(-4); d.lo.push(-16); }
  const make = (size, rho) => ({ t: T0 + 80 * DAY, h: [40, 60, 80, 110], g: [330, 330, 330, 110], hard: [3, 3, 3, 1], gs: [1, size, 1, .5], sp: [.5, .5, .5, .5], rho: [250, 250, rho, rho], T: [-1, -2, -4, -8], age: [70, 62, 34.5, 9] });
  const all = p => weak(p, d, 0).map(l => [l.at, l.score]), lead = p => { const s = Object.fromEntries(all(p)); return s[50] / s[30]; };
  assert.ok(lead(make(3, 200)) > 1.5 * lead(make(1, 200)));
  assert.deepEqual(all({ ...make(3, 200), grain: [1, 1, 1, .5] }), all(make(1, 200)));
  assert.deepEqual(observe(make(2, 200), { lat: 44, lon: -115, elev: 2300, aspect: 0 }).grain, [1, 2, 1, .5]);
});
test('a lossless WebP picture is read exactly, and a broken one is refused', () => {
  // Two 70 x 60 pictures saved by libwebp, one of smooth ground with noise and one of a few flat colors, and what went into them
  const hills = 'UklGRnQCAABXRUJQVlA4TGcCAAAvRcAOALmM6H8MhAQJ/79rjgnof/IidZSgoG0bpuYPvDsEIkJh2zZIOoZHoisfqk0f06Ciw+CjBxe4B4OGbcPE5897SRoE1wA6DACAaDJm27Zt27Zt/h9CgoRgcIrDNpIU6Z7/mJnv8o/yYXs3goEJaEk4ctvIkSan3VMVXW9QQPTQ/1d6o3f0wE/yom/k4wCHJKIxSnBKMpLTApW4IjVtaIs63JOBjmhCM17ISje04wMLCL3oP3q5ubq7eaAnfpE39VHAFwpEJKYJSnEmlcsUtEQVrkmj1mp0qMcDGelkNJsseCUb3dFhdwI8EqAjgI8QcmSDOhLQR4A5QtgjG9yRgD8CwhEiHtmQ3mf7OUB+avnnBso70/+PRX2zx+bH0B6kD/0M+rou+EcwdjXxOhVzczdt6hTWXqp2PQN7TdWy8+AsKVv3r7grO++gf+FtJO/CEvgL8vYi7Q+MYC7rxhIJxzvtyDVEw6SdiYT4pfm/T5DMJN25Julox228n742skniFsYOzXWKfCBuIfUQqHYUfVG3xkrZ33HY+z5Wp6jaiTqWGvW2NqoAmq6wW++PB2mbOwjmYB3s3+1hd0LXTBjLnrqNJeh7gliC1TGR1t+PMTS5y571zycytrYfysEy5Nr8T51iaiWIJZilSJi3lBHX5n/rFEuHH8pBa9dk7ewgMB+UEe/Hhv7F1ogfyOQiYOzY2HnYdzjQEUcHkMkudJTze/vN80HW7P3Q7Nr+hOs770Cym42Fkh13gznZ7aXe7w6MZ18Xs0Tez/1qPR+0ja6tv+oU32fejbNK1ig1KhL+qbTJ+zYqEgMA', few = 'UklGRmYAAABXRUJQVlA4TFkAAAAvRcAOALkyRPQ/wCiSJEUpa/2/2tjCMV8QZNuGer8TbA5CkQMyDHeh8w8EgABACgAQAEHlwKFyIKgcJKgcuFA5EARcJsoAzOyWLpiQWWzmLhTdCo7Kb+bXAAA=';
  for (const [file, rgb] of [[hills, (x, y) => [128 + Math.floor(x * y / 900), Math.floor((x * x + y * 3) / 4) % 256, (x * 37 + y * y) % 256]], [few, (x, y) => [(Math.floor(x / 9) + Math.floor(y / 7)) % 3 * 90, Math.floor(x / 5) % 2 * 200, 7]]]) {
    const p = webp(Buffer.from(file, 'base64')); assert.deepEqual([p.width, p.height], [70, 60]); const want = []; for (let y = 0; y < 60; y++) for (let x = 0; x < 70; x++) want.push(...rgb(x, y), 255); assert.deepEqual([...p.data], want);
    assert.throws(() => webp(Buffer.from(file, 'base64').subarray(0, 60)), /not a lossless WebP/);
  }
  assert.throws(() => webp(Buffer.from('<html>not a picture at all</html>')), /not a lossless WebP/);
});

test('a profile follows SWAG: hardness steps with plus and minus, grain size to half a millimeter, water and density, symbols and a readable table', () => {
  assert.deepEqual([1, 1.3, 1.7, 3, 3.5, 6, 9].map(hand), ['F', 'F+', '4F−', '1F', 'P−', 'I', 'I']); assert.deepEqual([.1, .3, .4, .9, 1.3, 2.6].map(grain), ['0.1', '0.3', '0.5', '1.0', '1.5', '2.5']);
  assert.deepEqual([undefined, 0, 2, 5, 10, 20].map(water), ['', 'D', 'M', 'W', 'V', 'S']); assert.equal(dense(187), '190'); assert.equal(dense(undefined), '');
  assert.deepEqual([{ kind: 'N' }, { kind: 'N', pp: .3 }, { kind: 'N', pp: 0 }, { kind: 'C', ice: 1 }, { kind: 'C' }, { kind: 'X' }].map(form), [['PP'], ['DF', 'PP'], ['DF'], ['IF'], ['MFcr'], ['FCxr']]); assert.ok(Object.values(KINDS).every(k => k[2]));
  const t = rows([0, 1, 2, 50, 98, 99], 100, 10); assert.ok(t.every((v, i) => (t[i + 1] ?? 100) - v >= 10 - 1e-9), t.join()); assert.equal(t[0], 0); assert.equal(rows([0, 50], 100, 10)[1], 50);
});
test('the drawing holds temperature, air and density, in light and thin snow too, and a report saved before it had them still draws', () => {
  const f = v => Array(20).fill(v), t = Date.UTC(2026, 11, 10, 11), p = { t, h: f(0).map((_, i) => 2 * (i + 1)), g: f(440), hard: f(2), gs: f(1), sp: f(.2), rho: f(270), T: f(0).map((_, i) => -i / 2), lwc: f(0), age: f(0).map((_, i) => 60 - 3 * i) };
  const r = make({ N: p }, { lat: 45, lon: -116, elev: 2000, angle: 35, side: 'N', place: 'us', days: { day: [], p: [], rain: [], t: [], hi: [], lo: [] }, tz: -8, weather: { t: [t - 36e5, t, t + 36e5], ta: [-9, -7, 5] } }), s = r.sides.N;
  assert.equal(r.air, -7); assert.deepEqual(s.temps[0], [2.7, 0]); assert.deepEqual(s.temps.at(-1), [s.depth, -9.5]); near(s.layers[0].rho, 200, 1); // 40 cm is drawn 1.35 times as deep, with the same water
  const now = side(r, 'N'); assert.match(now, /not an observed pit/); assert.match(now, /Air −7°C/); assert.match(now, />200</); assert.match(now, /Snow depth 54 cm/); assert.doesNotMatch(now, /NaN|undefined/);
  const old = JSON.parse(JSON.stringify(r)); delete old.air; delete old.sides.N.temps; for (const l of old.sides.N.layers) for (const k of ['rho', 'wet', 'pp', 'ice']) delete l[k];
  const was = side(old, 'N'); assert.doesNotMatch(was, /NaN|undefined|Air /); assert.match(was, /class="profile"/);
});
