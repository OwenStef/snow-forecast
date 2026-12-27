import test from 'node:test'; import assert from 'node:assert/strict';
import './public/avalanche.js';
const A = globalThis.Avalanche;
const map = (over = {}) => ({ id: 7, properties: { name: 'North', center: 'Center', center_id: 'C', danger: 'considerable', travel_advice: 'Careful', link: 'https://c.org/', start_date: '2026-12-26T14:00:00', end_date: '2026-12-27T12:00:00', off_season: false, warning: { product: null }, ...over } });
const product = (over = {}) => ({ product_type: 'forecast', published_time: '2026-12-26T14:00:00+00:00', danger: [{ lower: 1, middle: 2, upper: 3, valid_day: 'current' }, { lower: -1, middle: 2, upper: 3, valid_day: 'tomorrow' }], forecast_avalanche_problems: [{ rank: 1, name: 'Wind Slab', likelihood: 'likely', size: ['1', '2'], location: ['north upper', 'east upper', 'north middle'] }], forecast_zone: [{ id: 7, name: 'North' }], ...over });
test('the rating is the center\'s own, and incomplete ratings are left out', () => {
  const z = A.zone(map(), product());
  assert.equal(z.level, 3); assert.deepEqual(z.now, [3, 2, 1]); assert.equal(z.next, null); assert.equal(z.from, '2026-12-26T14:00:00.000Z');
  assert.deepEqual(A.where(z.problems[0].where), [['Above treeline', ['N', 'E']], ['Near treeline', ['N']]]);
});
test('details from another forecast are never mixed in', () => {
  for (const p of [null, product({ published_time: '2026-02-22T14:31:00+00:00' }), product({ product_type: 'summary' })]) assert.equal(A.zone(map(), p).now, undefined);
});
test('no rating and expired forecasts are never shown as current', () => {
  const at = Date.parse('2026-12-27T00:00:00Z');
  assert.ok(A.live(A.zone(map()), at)); assert.ok(!A.live(A.zone(map()), at + 864e5));
  const none = A.zone(map({ danger: 'no rating' }), product()); assert.equal(none.level, 0); assert.ok(!A.live(none, at)); assert.equal(none.now, undefined);
});
test('a forecast issued the evening before is for the next day', () => {
  assert.equal(new Date(A.day(A.zone(map({ start_date: '2026-12-27T02:00:00', end_date: '2026-12-28T02:00:00' })))).toLocaleDateString('en-US', { timeZone: 'America/Los_Angeles', day: 'numeric' }), '27');
});
