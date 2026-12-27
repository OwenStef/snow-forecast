import test from 'node:test'; import assert from 'node:assert/strict';
import { current, europe, serviceOf, SERVICES } from './europe.mjs';
import { REGIONS } from './places.mjs';
import './public/avalanche.js';
const live = globalThis.Avalanche.live, now = Date.parse('2026-12-27T12:00:00Z');
const bulletin = (region, over = {}) => ({ publicationTime: '2026-12-26T16:00:00Z', validTime: { startTime: '2026-12-26T16:00:00Z', endTime: '2026-12-27T16:00:00Z' }, regions: [{ regionID: region, name: 'Test Region' }], dangerRatings: [{ mainValue: 'moderate' }, { mainValue: 'considerable' }], ...over });
test('a region gets the highest level its service gives, with the dates', () => {
  const z = current([bulletin('CH-4222')], 'CH-4222', now);
  assert.deepEqual([z.level, z.name, z.center, z.from, z.until], [3, 'Zermatt', 'SLF', '2026-12-26T16:00:00.000Z', '2026-12-27T16:00:00.000Z']);
  assert.ok(live(z, now)); assert.ok(!live(z, now + 5 * 36e5));
});
test('the newest bulletin in force wins, and one that has not started waits', () => {
  const next = bulletin('CH-4222', { validTime: { startTime: '2026-12-27T16:00:00Z', endTime: '2026-12-28T16:00:00Z' }, dangerRatings: [{ mainValue: 'very_high' }] });
  const update = bulletin('CH-4222', { publicationTime: '2026-12-27T07:00:00Z', dangerRatings: [{ mainValue: 'high' }] });
  assert.equal(current([bulletin('CH-4222'), next, update], 'CH-4222', now).level, 4);
  const z = current([bulletin('CH-4222'), next], 'CH-4222', now), turn = globalThis.Avalanche.turn;
  assert.deepEqual([z.level, turn(z, now).level, turn(z, now + 5 * 36e5).level, live(turn(z, now + 5 * 36e5), now + 5 * 36e5)], [3, 3, 5, true]);
  assert.ok(!live(turn(z, now + 30 * 36e5), now + 30 * 36e5));
});
test('no rating, an unknown word or no end date is never a level', () => {
  for (const over of [{ dangerRatings: [] }, { dangerRatings: [{ mainValue: 'no_snow' }] }, { validTime: { startTime: '2026-12-26T16:00:00Z' } }]) assert.equal(current([bulletin('FR-01', over)], 'FR-01', now).level, 0);
  assert.equal(current([bulletin('FR-02')], 'FR-01', now).level, 0);
});
test('services that have not allowed it are links only, and are not even asked', async () => {
  const asked = [], { zones, places } = await europe(REGIONS, null, now, async url => { asked.push(url); const s = url.match(/\d-([A-Z][\w-]*)\.json$/)[1]; return { bulletins: Object.values(await ids).filter(id => serviceOf(id) === s).map(id => bulletin(id)) }; });
  for (const s of ['DE-BY', 'AT-08', 'ES-AR', 'AD', 'SE', 'ES-CT-L']) assert.ok(!asked.some(u => u.endsWith(`-${s}.json`)), s);
  for (const [id, z] of Object.entries(zones)) { assert.equal(z.level, z.rated ? 3 : 0, id); assert.match(z.link, /^https:/); assert.equal(!!z.credit?.text, z.rated, id); }
  assert.equal(zones[places.zugspitze].rated, false); assert.equal(zones[places['lech-zurs']].rated, false);
  const europeIds = new Set(REGIONS.filter(g => g.area === 'Europe').flatMap(g => g.resorts.map(r => r.id)));
  assert.ok(Object.keys(places).every(id => europeIds.has(id)), 'a listed ski area is not on the site'); assert.equal(Object.keys(places).length, europeIds.size - 4);
});
const ids = europe(REGIONS, null, now, async () => ({ bulletins: [] })).then(x => x.places);
test('a service that does not answer keeps its last rating, which still expires', async () => {
  const down = async () => { throw new Error('down'); }, before = current([bulletin('CH-4222')], 'CH-4222', now);
  const { zones } = await europe(REGIONS, { zones: { 'CH-4222': before } }, now, down);
  assert.equal(zones['CH-4222'].level, 3); assert.ok(!live(zones['CH-4222'], now + 5 * 36e5));
  assert.equal(zones['CH-4115'].gone, true); assert.equal(zones['CH-4115'].level, 0);
});
test('the longest service code wins', () => { assert.equal(serviceOf('ES-CT-L-01'), 'ES-CT-L'); assert.equal(serviceOf('IT-32-BZ-18-02'), 'IT-32-BZ'); assert.ok(SERVICES[serviceOf('NO-3032')].rated); });
