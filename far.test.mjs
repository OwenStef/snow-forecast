import { test } from 'node:test'; import assert from 'node:assert/strict';
import { air, beyond, chance, KIND, near, NEAR } from './public/pit/far.mjs'; import { wetter } from './public/pit/local.mjs';
import { observe } from './public/pit/observer.mjs'; import { layers, weak, KINDS } from './public/pit/layers.mjs';
const DAY = 864e5, H = 36e5, T0 = Date.UTC(2025, 9, 1), fill = (n, v) => Array(n).fill(v), hours = (days, ta) => ({ elev: 1000, t: fill(days * 24, 0).map((_, i) => T0 + i * H), ta: fill(days * 24, ta) });

test('warmth is taken at the height of the point and up to the day asked for', () => {
  const cold = air(hours(100, 3.5), 2000); assert.ok(Math.abs(cold.warm + .3) < 1e-9); assert.equal(cold.thaw, 0);
  const w = hours(100, 0); w.ta = w.ta.map((_, i) => i < 50 * 24 ? 0 : 10); assert.equal(air(w, 1000, T0 + 50 * DAY - H).warm, 0); assert.equal(air(w, 1000).thaw, 10);
});
test('the western US keeps its own rules, southern Canada keeps the grain types, and everywhere else gets both new ones', () => {
  const w = hours(80, -5); assert.deepEqual(beyond(39.6, -105.9, w, 3400), {});
  for (const [a, o] of [[51.3, -117.5], [50.1, -122.9], [51.2, -115.6]]) assert.deepEqual(beyond(a, o, w, 2000), { far: true });
  for (const [a, o] of [[61.1, -149.7], [59.4, -136.3], [46.5, 8], [-43.5, 170.9], [63.4, 13.1]]) assert.ok(beyond(a, o, w, 1500).air, `${a} ${o}`);
});
const pit = () => { const n = 20; return { t: T0 + 180 * DAY, h: fill(n, 0).map((_, i) => 8 * (i + 1)), g: fill(n, 440), hard: fill(n, -2), gs: fill(n, 1), sp: fill(n, .4), rho: fill(n, 300), T: fill(n, -1), age: fill(n, 0).map((_, i) => 170 - 8 * i), lwc: fill(n, 0) }; }, at = { lat: 46.5, lon: 8, elev: 2200, aspect: 0 };
test('after a warm month, layers are named melted grains far more than after a cold one, with real kinds only', () => {
  const melted = air => observe(pit(), { ...at, far: true, air }).kinds.filter(k => k === 'M').length; assert.ok(melted({ warm: .4, thaw: 5 }) >= 10); assert.ok(melted({ warm: -.9, thaw: 0 }) <= 2);
  assert.ok(observe(pit(), { ...at, far: true, air: { warm: 0, thaw: 1 } }).kinds.every(k => KINDS[k])); assert.equal(KIND.length, 48); assert.ok(KIND.every(r => r.length === 8 && r.every(Number.isFinite)));
});
test('weak layers far away come from the chance learned there, best first and well apart', () => {
  const days = { day: [], p: [], rain: [], t: [], hi: [], lo: [] }; for (let d = 0; d < 180; d++) { days.day.push(T0 + d * DAY); days.p.push(d % 12 < 2 ? 2 : 0); days.rain.push(0); days.t.push(-8); days.hi.push(-4); days.lo.push(-12); }
  const p = observe(pit(), { ...at, far: true, air: { warm: -.8, thaw: 0 } }), W = weak(p, days, 1); assert.equal(W.length, 3); assert.ok(W.every((w, i) => w.score > 0 && w.score < 1 && w.kind && W.every((v, k) => k === i || Math.abs(v.at - w.at) > 16)));
  const x = near(60, 160, layers(p), [{ at: 60, score: 1 }], p.far); assert.equal(x.length, NEAR.length - 1); assert.ok(x.every(Number.isFinite)); assert.ok(chance(x) > 0 && chance(x) < 1);
  assert.ok(near(60, 160, layers(p), [], p.far).every(Number.isFinite));
});
test("only Australia's high country gets more snow than the weather model gives", () => {
  const w = { elev: 1300, p: [1, 0], sn: [1, 0] }; assert.equal(wetter(w, -36.4, 148.3, 1300), w); assert.equal(wetter(w, -43.5, 170.9, 1900), w); assert.equal(wetter(w, 46, 8, 2000), w);
  const more = wetter(w, -36.4, 148.3, 1900); assert.ok(Math.abs(more.p[0] - 2.4) < 1e-9 && Math.abs(more.sn[0] - 2.4) < 1e-9 && w.p[0] === 1);
});
