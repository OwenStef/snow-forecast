import { test } from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { forcing } from './public/pit/forcing.mjs'; import { files, read, run } from './public/pit/model.mjs'; import { kind, layers, weak, KINDS } from './public/pit/layers.mjs'; import { observe } from './public/pit/observer.mjs';
const H = 36e5, DAY = 864e5, T0 = Date.UTC(2026, 9, 1);
// Sunny days, with a wet one every tenth day
const raw = days => { const n = days * 24, t = Array.from({ length: n }, (_, i) => T0 + i * H), wet = i => Math.floor(i / 24) % 10 === 5, sun = i => Math.max(0, Math.sin((i % 24 - 13) / 11 * Math.PI)); return { t, elev: 3000, ta: t.map((_, i) => -8 + 5 * sun(i)), td: t.map((_, i) => wet(i) ? -8.5 : -18), p: t.map((_, i) => wet(i) ? 1 : 0), sw: t.map((_, i) => (wet(i) ? 100 : 450) * sun(i)), cc: t.map((_, i) => wet(i) ? 100 : 5), vw: t.map(() => 3), dw: t.map(() => 270) }; };
const station = (days, gain) => { const out = {}; let fall = 0; for (let d = 0; d <= days; d++) { out[new Date(T0 + d * DAY).toISOString().slice(0, 10)] = { fall, water: fall, avg: 17.6 }; fall += gain(d); } return { km: 3, elev: 3000, days: out }; };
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
  const f = forcing(raw(10), [], 4000, 0); near(sum(f.psum), 24, .01); near(f.ta[0] - raw(10).ta[0], -6.5, .01); assert.equal(f.used, 0);
});
test('grain codes become the classes people know', () => { assert.deepEqual([110, 220, 330, 450, 550, 660, 772, 750, 880, 990].map(kind), ['N', 'N', 'R', 'F', 'D', 'S', 'C', 'M', 'C', 'X']); });
test('layers are named the way an observer would, from what the model says about their grains', () => {
  const at = { lat: 39.7, lon: -105.9, elev: 3400, aspect: 0 }, make = (gs, sp, age, g) => { const n = 20, f = v => Array(n).fill(v); return { t: Date.UTC(2026, 0, 20), h: f(0).map((_, i) => 5 * (i + 1)), g: f(g), hard: f(-2), gs: f(gs), sp: f(sp), rho: f(260), T: f(-6), age: f(age) }; };
  const middle = p => observe(p, at).kinds.slice(8, 14).join(''); assert.match(middle(make(.4, .5, 15, 440)), /^R+$/); assert.match(middle(make(2, .05, 80, 440)), /^[FD]+$/);
  const p = make(1, .3, 30, 440); p.g[10] = 772; const k = observe(p, at).kinds; assert.equal(k.length, 20); assert.ok(k.every((c, i) => c !== 'C' || i === 10)); assert.ok(layers(p).every(l => k.includes(l.kind)));
  assert.equal(observe({ h: [] }, at).kinds, undefined); assert.ok(observe(make(1, .3, 30, 440), { ...at, lat: 61, lon: -149, aspect: null }).kinds.every(c => KINDS[c]));
});
test('the weak layers listed are old surfaces from the longest dry spells, the softer first', () => {
  const p = { t: 0, h: [20, 25, 60, 80], g: [440, 550, 330, 110, 0], hard: [3, 1, 3, 1], gs: [1, 2, .3, .5], sp: [.2, .1, .6, .5], rho: [250, 220, 250, 80], T: [-1, -2, -4, -8], age: [60, 50, 20, 1] }, L = layers(p);
  assert.deepEqual(L.map(l => [l.top, l.bottom, l.kind]), [[0, 20, 'N'], [20, 55, 'R'], [55, 60, 'D'], [60, 80, 'F']]); const [first, second] = weak(p, L);
  assert.equal(first.kind, 'D'); assert.equal(Math.round(first.dry), 30); assert.equal(first.buried, 20); assert.ok(Math.abs(first.at - second.at) > 20); assert.ok(weak(p, L, 9).every(w => w.at >= 8));
  assert.deepEqual(layers({ h: [] }), []); assert.deepEqual(weak({ h: [] }), []);
});
test('the model runs, gives sunny and shady slopes different snow, and reaches the last day', { timeout: 120000 }, async () => {
  const Snowpack = (await import('./public/pit/snowpack.mjs')).default, w = forcing(raw(45), [station(45, d => d % 10 === 5 ? 1.2 : 0)], 3000, 0);
  const { code, res } = await run(Snowpack, { lat: 40, lon: -106, elev: 3000 }, w, { slopes: [0, 180], start: 1 / 3 }), [flat, north, south] = [0, 1, 2].map(i => read(res[i]).at(-1));
  assert.equal(code, 0); for (const p of [flat, north, south]) { assert.ok(w.t.at(-1) - p.t < 2 * DAY); assert.ok(p.h.at(-1) > 15, `${p.h.at(-1)}`); assert.equal(p.g.length, p.h.length + 1); }
  const top = p => p.T.at(-1); assert.ok(top(north) < top(south), `${top(north)} ${top(south)}`); assert.ok(layers(north).some(l => 'FD'.includes(l.kind)));
});
test('its license and the way to rebuild it are kept beside it', () => { assert.match(readFileSync('public/pit/LICENSE-SNOWPACK.txt', 'utf8'), /LESSER GENERAL PUBLIC LICENSE/); const c = readFileSync('public/pit/SOURCE.md', 'utf8').match(/[0-9a-f]{40}/)[0]; assert.ok(readFileSync('snowpack/build.sh', 'utf8').includes(c)); assert.ok(files({ lat: 1, lon: 1, elev: 1 }, { t: [0], ta: [0], rh: [1], vw: [0], dw: [0], iswr: [0], ilwr: [0], psum: [0] }).out['/io.ini'].includes('NUMBER_SLOPES = 9')); });
