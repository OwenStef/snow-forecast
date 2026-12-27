import test from 'node:test'; import assert from 'node:assert/strict';
import './public/avalanche.js';
const A = globalThis.Avalanche;
const map = (over = {}) => ({ id: 7, properties: { name: 'North', center: 'Center', center_id: 'C', danger: 'considerable', travel_advice: 'Careful', link: 'https://c.org/', start_date: '2026-12-26T14:00:00', end_date: '2026-12-27T12:00:00', off_season: false, warning: { product: null }, ...over } });
test('the rating is the center\'s own, with its dates and advice', () => {
  const z = A.zone(map());
  assert.deepEqual([z.level, z.advice, z.from, z.until], [3, 'Careful', '2026-12-26T14:00:00.000Z', '2026-12-27T12:00:00.000Z']);
});
test('no rating and expired forecasts are never shown as current', () => {
  const at = Date.parse('2026-12-27T00:00:00Z');
  assert.ok(A.live(A.zone(map()), at)); assert.ok(!A.live(A.zone(map()), at + 864e5));
  const none = A.zone(map({ danger: 'no rating' })); assert.equal(none.level, 0); assert.equal(none.advice, null); assert.ok(!A.live(none, at));
});
test('a forecast issued the evening before is for the next day', () => {
  assert.equal(new Date(A.day(A.zone(map({ start_date: '2026-12-27T02:00:00', end_date: '2026-12-28T02:00:00' })))).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', day: 'numeric' }), '27');
});
test('a rating covers a later date only when it holds at noon there', () => {
  const tz = 'America/Los_Angeles', c = (from, to, d) => A.covers(A.zone(map({ start_date: from, end_date: to })), d, tz);
  assert.ok(c('2026-12-27T15:00:00', '2026-12-28T12:00:00', '2026-12-27')); assert.ok(!c('2026-12-27T15:00:00', '2026-12-28T12:00:00', '2026-12-28'), 'ends at 4 AM');
  assert.ok(c('2026-12-28T00:30:00', '2026-12-29T00:30:00', '2026-12-28'), 'issued the evening before'); assert.ok(!c('2026-12-28T00:30:00', '2026-12-29T00:30:00', '2026-12-30'));
  assert.ok(!A.covers(A.zone(map({ danger: 'no rating' })), '2026-12-26', tz)); assert.ok(!c('2026-12-27T15:00:00', null, '2026-12-28'));
});
test('details come only from the forecast on the map, and incomplete ratings are left out', () => {
  const product = (over = {}) => ({ product_type: 'forecast', published_time: '2026-12-26T14:00:00+00:00', danger: [{ lower: 1, middle: 2, upper: 3, valid_day: 'current' }, { lower: -1, middle: 2, upper: 3, valid_day: 'tomorrow' }], forecast_avalanche_problems: [{ rank: 1, name: 'Wind Slab', likelihood: 'likely', size: ['1', '2'], location: ['north upper', 'east upper', 'north middle'] }], ...over });
  const z = A.zone(map()), d = A.detail(z, product());
  assert.deepEqual(d.now, [3, 2, 1]); assert.equal(d.next, null); assert.deepEqual(A.where(d.problems[0].where), [['Above treeline', ['N', 'E']], ['Near treeline', ['N']]]);
  for (const p of [null, product({ published_time: '2026-02-22T14:31:00+00:00' }), product({ product_type: 'summary' })]) assert.equal(A.detail(z, p), null);
  assert.equal(A.detail(A.zone(map({ danger: 'no rating' })), product()), null);
});
