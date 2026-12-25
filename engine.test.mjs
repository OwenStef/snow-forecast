import test from 'node:test'; import assert from 'node:assert/strict';
import { BLOCKS, REGIONS, pick, inside, average, dayZero, nwsSnow, snowInches, toBlocks, wall } from './engine.mjs';
const TZ = 'America/Los_Angeles', H = 3600e3, now = Date.parse('2026-12-25T14:00:00Z'), start = dayZero(now, TZ); // 6am in Tahoe
const R = { base: 6000, mid: 7500, summit: 9000 };
const hours = (n, p, c) => ({ time: Array.from({ length: n }, (_, i) => new Date(start + i * H).toISOString().slice(0, 16)), precipitation: Array(n).fill(p), temperature_2m: Array(n).fill(c) });
test('day starts at 6am local, and 3am belongs to the night before', () => {
  assert.equal(new Date(start).toISOString(), '2026-12-25T06:00:00.000Z');
  assert.equal(new Date(dayZero(now - 3 * H, TZ)).toISOString(), '2026-12-24T06:00:00.000Z');
});
test('snow depends on temperature', () => { assert.equal(snowInches(25.4, 5), 0); assert.equal(snowInches(25.4, 0), 10); assert.ok(snowInches(25.4, -10) > 15); });
test('hours land in the right block, and a partial block is blank', () => {
  const b = toBlocks(hours(31, 2.54, 0), R, start, wall(now, TZ)); // 30 whole hours
  assert.ok(Math.abs(b.snow.mid[0] - 12) < .01); assert.ok(Math.abs(b.snow.mid[1] - 12) < .01); assert.equal(b.snow.mid[2], null);
  assert.ok(b.snow.base[0] < b.snow.mid[0] && b.snow.summit[0] > b.snow.mid[0]);
});
test('NWS amounts keep their total', () => {
  const s = nwsSnow({ values: [{ validTime: '2026-12-25T14:00:00+00:00/P1D', value: 254 }] }, start, now, TZ);
  assert.ok(Math.abs(s[0] + s[1] - 10) < .02); assert.equal(s[2], null);
});
test('average skips models with no value', () => { const a = Array(BLOCKS).fill(null), b = [...a]; a[0] = 2; b[0] = 4; a[1] = 3; assert.deepEqual(average([a, b]).slice(0, 3), [3, 3, null]); });
test('resort ids are unique', () => { const ids = REGIONS.flatMap(g => [g.id, ...g.resorts.map(r => r.id)]); assert.equal(new Set(ids).size, ids.length); });
test('point in polygon', () => { const g = { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] }; assert.ok(inside({ lat: 1, lon: 1 }, g)); assert.ok(!inside({ lat: 3, lon: 1 }, g)); });
test('combined responses split by model', () => { const h = pick({ time: ['t'], precipitation_a: [1], precipitation_a_b: [2] }, 'a'); assert.deepEqual([h.time, h.precipitation], [['t'], [1]]); });
