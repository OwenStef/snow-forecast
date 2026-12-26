import test from 'node:test'; import assert from 'node:assert/strict';
import './public/extras.js';
import { areaRuns, squares } from './odds.mjs';
const X = globalThis.Extras, list = v => Array(30).fill(v);
const wx = () => ({ gust: list(10), hi: list(25), level: list(3000), liquid: list(0) });
test('best day has the most fresh snow, unless wind or rain spoil it', () => {
  const b = list(0), w = wx(); b[3] = 9; b[7] = 12;
  assert.equal(X.skiDays(b, w, 8000, 8000)[0].i, 4);
  w.gust[8] = 70; assert.equal(X.skiDays(b, w, 8000, 8000)[0].i, 2);
  assert.match(X.reason(X.skiDays(b, w, 8000, 8000)[0]), /^9″ overnight, light wind, high 25°$/);
  w.level[3] = 9500; w.liquid[3] = 1; assert.ok(X.skiDays(b, w, 8000, 8000).find(d => d.i === 2).rain);
});
const region = (made, start, v) => ({ made, start, resorts: [{ id: 'a', average: { base: list(v), mid: list(v), summit: list(v) } }] });
test('earlier forecasts are kept and compared by date', () => {
  const old = region('2026-12-25T12:00:00Z', '2026-12-25', 1), now = region('2026-12-26T12:00:00Z', '2026-12-26', 3);
  now.past = X.keepPast(old, now.made);
  assert.equal(now.past.length, 1);
  const c = X.change(now, 'a', 'mid', now.resorts[0].average.mid, 0, 5);
  assert.deepEqual([c.before, c.now, c.moved, c.since], [8, 24, 1, 'since yesterday']);
  assert.equal(X.keepPast({ ...now, made: '2026-12-26T14:00:00Z' }, '2026-12-26T15:00:00Z').length, 2);
  assert.equal(X.keepPast(now, '2026-12-28T12:00:00Z').length, 0);
});
test('odds follow the spread of the runs, centered on the app total', () => {
  const runs = Array.from({ length: 40 }, (_, i) => [i < 20 ? 20 : 60]), odds = { start: '2026-12-26', areas: { a: { mid: runs } } };
  assert.deepEqual(X.chances(odds, '2026-12-26', 'a', 'mid', 0, 1, 4), [100, 50, 0]);
  assert.deepEqual(X.chances(odds, '2026-12-26', 'a', 'mid', 0, 1, 8), [100, 50, 50]);
  assert.equal(X.chances(odds, '2026-12-30', 'a', 'mid', 0, 1, 8), null);
});
test('every run becomes daily snow at each height', () => {
  const start = Date.parse('2026-12-26T06:00:00Z'), time = Array.from({ length: 48 }, (_, i) => new Date(start + i * 36e5).toISOString().slice(0, 16));
  const h = { time, precipitation: Array(48).fill(1), temperature_2m: Array(48).fill(0), precipitation_member01: Array(48).fill(0), temperature_2m_member01: Array(48).fill(0) };
  const o = areaRuns(h, { base: 7000, mid: 8000, summit: 9000 }, 8000, start, start);
  assert.equal(o.mid.length, 2); assert.ok(o.mid[0][0] > 90); assert.equal(o.mid[1][0], 0); assert.ok(o.base[0][0] < o.mid[0][0]);
  assert.equal(squares([{ lat: 39.19, lon: -120.25, mid: 8000 }, { lat: 39.17, lon: -120.24, mid: 7000 }])[0].list.length, 2);
});
