import test from 'node:test';
import assert from 'node:assert/strict';
import { isWinter, thin, worldWarnings } from './world-warnings.mjs';
const p = (event, capurl = 'sk-shmu-sk/1.xml') => ({ event, capurl });
test('keeps snow, ice and extreme cold in many languages, and nothing the map gets elsewhere', () => {
  for (const e of ['Moderate icing warning', 'Freezing rain, icing', 'Yellow snow-ice warning', 'HeavySnow Advisory', 'Aviso de nevadas', 'Icy Road', 'Neige-verglas', 'Glatteis', 'cold wave']) assert.ok(isWinter(p(e)), e);
  for (const e of ['Wind Level 1', 'Avalanches', 'Snow avalanche', 'Tropical Service', 'Police notice', 'Flood Warning', 'Extreme Heat']) assert.ok(!isWinter(p(e)), e);
  assert.ok(!isWinter(p('Winter Storm Warning', 'us-noaa-nws-en/1.xml')));
});
test('drops only the points that barely change an outline', () => {
  assert.deepEqual(thin([[0, 0], [1, .001], [2, 0], [2, 2], [0, 2], [0, 0]]), [[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]);
});
test('names who issued each warning, once, and leaves out the ones that are over', async () => {
  const geometry = { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] }, now = Date.parse('2026-12-27T12:00:00Z');
  const f = (expires, event = 'Snow') => ({ properties: { ...p(event), areadesc: 'Tatry', s: 3, onset: null, expires }, geometry });
  const get = async u => u.includes('sources') ? { sources: [{ source: { sourceId: 'sk-shmu-sk', byLanguage: [{ code: 'sk', name: 'SHMU' }, { code: 'en', name: 'Slovakia' }], metLink: 'http://shmu.sk' } }] } : { features: [f('2026-12-28T00:00:00Z'), f('2026-12-28T00:00:00Z'), f('2026-12-27T00:00:00Z'), f('2026-12-28T00:00:00Z', 'Wind'), f(null, 'Ice')] };
  const d = await worldWarnings(get, now); assert.equal(d.features.length, 2); assert.deepEqual(d.features[0].properties, { event: 'Snow', area: 'Tatry', level: 3, from: null, to: '2026-12-28T00:00:00Z', who: 'Slovakia', link: 'http://shmu.sk' });
  await assert.rejects(worldWarnings(async () => ({}), now));
});
