import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { HOURS, byHour, blend, toBlocks } from './engine.mjs'; import './public/hours.js';
const T = Hours, H = 36e5, start = Date.parse('2026-12-25T06:00Z'), f = { start: '2026-12-25', hours: HOURS };
const R = { base: 6000, mid: 7500, summit: 9000 };
const area = (snow, level = () => 5000, agree = () => 100) => { const a = g => Array.from({ length: HOURS }, (_, i) => g(i)), s = a(snow); return { snow: { base: s, mid: s, summit: s }, level: a(level), agree: a(i => snow(i) ? agree(i) : 0) }; };
const during = (a, b, v = .5) => i => i >= a && i < b ? v : 0;
test('hours add up to the 12-hour totals', () => {
  const series = (p, n) => ({ time: Array.from({ length: n }, (_, i) => new Date(start + (i + 1) * H).toISOString().slice(0, 16)), precipitation: Array.from({ length: n }, (_, i) => p * (1 + i % 5)), temperature_2m: Array.from({ length: n }, (_, i) => -4 + i % 7) });
  const h = { gfs_hrrr: series(.4, 48), icon_global: series(1.1, HOURS) }, list = Object.entries(h).map(([id, x]) => [id, x, toBlocks(x, R, start, start + 3 * H)]);
  const by = byHour(list, R, start, start + 3 * H, 'west');
  assert.equal(by.snow.mid[2], null); assert.ok(by.snow.mid[3] > 0);
  for (const e of ['base', 'mid', 'summit']) { const all = blend(Object.fromEntries(list.map(([id, , b]) => [id, b.snow[e]])), 'west'); for (let b = 0; b < 14; b++) assert.ok(Math.abs(T.sum(by.snow[e], b * 12, b * 12 + 12) - all[b]) < .07, `${e} ${b}`); }
});
test('a storm starts, peaks and stops; a short break does not split it', () => {
  const [s, ...more] = T.storms(area(i => i >= 20 && i < 25 ? .2 : i >= 29 && i < 32 ? 1 : i >= 60 && i < 70 ? .3 : 0), 'mid', 10);
  assert.deepEqual([s.from, s.to, s.heavy, s.now], [20, 32, [29, 32], false]); assert.equal(s.total, 4);
  assert.deepEqual(more.map(x => [x.from, x.to]), [[60, 70]]);
});
test('a storm needs an inch and half of the models', () => {
  assert.equal(T.storms(area(during(20, 22, .3)), 'mid', 0).length, 0);
  assert.equal(T.storms(area(during(20, 30), undefined, () => 40), 'mid', 0).length, 0);
});
test('a storm under way counts only what is left', () => { const [s] = T.storms(area(during(5, 20)), 'mid', 10); assert.ok(s.now); assert.equal(s.total, 5); });
test('a day knows that snow runs past either end', () => {
  const w = T.within(area(during(20, 60)), 'mid', 24, 48, 0); assert.ok(w.before && w.after && !w.now);
  assert.equal(T.within(area(during(60, 70)), 'mid', 24, 48, 0), null);
});
test('snow level: a single drop, a rise before a drop, and none', () => {
  assert.deepEqual(T.turns(area(during(0, 40), i => i < 10 ? 8000 : i < 20 ? 8000 - (i - 9) * 300 : 5000), 0, 40).map(x => x.level), [8000, 5000]);
  const up = T.turns(area(during(0, 40), i => i < 5 ? 5900 : i < 12 ? 4800 : i < 25 ? 6900 : 3800), 0, 40); assert.deepEqual(up.map(x => x.level), [5900, 4800, 6900, 3800]); assert.deepEqual(up.map(x => x.by), [0, 5, 12, 25]);
  assert.deepEqual(T.turns(area(during(0, 40), () => 5000), 0, 40), []);
  const saw = T.turns(area(during(0, 60), i => i % 10 < 5 ? 5000 : 6200), 0, 60); assert.ok(saw.length <= 4);
});
test('a storm covers rain at the base right before and after it, and nothing else', () => {
  const by = f => Array.from({ length: HOURS }, (_, i) => f(i)), a = { ...area(during(20, 30)), water: by(i => i >= 16 && i < 33 || i === 5 ? .05 : 0), temp: by(i => i < 20 || i >= 30 ? 40 : 28) };
  const [s] = T.storms(a, 'mid', 0), w = T.event(a, s, 0, 0); assert.deepEqual([w.from, w.to, w.step], [16, 33, 1]);
  const cold = { ...a, temp: by(() => 25) }, x = T.event(cold, s, 0, 0); assert.deepEqual([x.from, x.to], [20, 30], 'light snow outside the storm does not move its times');
  assert.deepEqual(T.blocks(a.snow.mid, 18, 25, 3), [.5, 1.5, .5]);
});
test('near times are clock times and far ones are parts of the day', () => {
  assert.equal(T.say(f, 10, 0), 'Fri 4 PM'); assert.equal(T.say(f, 58, 0), 'Sun afternoon'); assert.equal(T.say(f, 72, 0, true), 'early Mon');
  assert.equal(T.sayIn(f, 60, 0), 'in the evening'); assert.equal(T.clock(f, 18), 'midnight'); assert.equal(T.clock(f, 6), 'noon');
});
test('the current hour follows the ski area, and days run 6am to 6am', () => {
  assert.equal(T.current(f, 'America/Los_Angeles', Date.parse('2026-12-25T14:40Z')), 0); assert.equal(T.current(f, 'Asia/Tokyo', Date.parse('2026-12-25T00:00Z')), 3);
  assert.deepEqual(T.dayHours(f, '2026-12-27'), [48, 72]); assert.equal(T.dayHours(f, '2027-01-02'), null); assert.equal(T.dayHours(f, '2026-12-24'), null);
});
test('refreshes that skip a region keep its hourly file', () => assert.match(readFileSync(new URL('.github/workflows/forecast.yml', import.meta.url), 'utf8'), /hours-\$id\.json/));

test('rain or snow follows the same rule as the snow totals', async () => {
  const { snowShare, nwsHours } = await import('./engine.mjs');
  for (const f of [20, 33, 34.7, 36, 40]) assert.ok(Math.abs(globalThis.Hours.share(f) - snowShare((f - 32) / 1.8)) < 1e-9);
  const T = globalThis.Hours, by = f => Array.from({ length: 168 }, (_, i) => f(i));
  const a = { temp: by(i => i < 20 ? 40 : 30), water: by(i => i >= 10 && i < 30 ? .1 : 0) };
  assert.deepEqual(T.wetSpell(a, 5), { from: 5, to: 41, step: 1 }); assert.deepEqual(T.wetSpell({ ...a, water: by(i => i > 80 ? .1 : 0) }, 5), { from: 78, to: 126, step: 3 });
  assert.equal(T.wetSpell(a, 60), null);
  assert.deepEqual([5, 12, 25].map(i => T.kind(a, i, 0)), ['dry', 'rain', 'snow']); assert.equal(T.kind(a, 25, 4), 'mix'); assert.equal(T.kind({ temp: [null], water: [null] }, 0, 0), null);
  assert.deepEqual(T.kinds(a, 6, 36, 6, 0), ['rain', 'rain', 'snow', 'snow', 'dry']);
  const start = Date.parse('2026-12-27T06:00Z'), w = nwsHours({ snowLevel: { values: [{ validTime: '2026-12-27T12:00:00+00:00/PT6H', value: 1524 }] }, windSpeed: { values: [{ validTime: '2026-12-27T15:00:00+00:00/PT1H', value: 16.09 }] }, windDirection: { values: [] } }, start, 'America/Los_Angeles');
  assert.deepEqual(w.level.slice(0, 6), [5000, 5000, 5000, 5000, null, null]); assert.equal(w.wind[1], 10); assert.equal(w.dir, undefined);
});
