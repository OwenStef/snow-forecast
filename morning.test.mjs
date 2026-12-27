import test from 'node:test';
import assert from 'node:assert/strict';
import './public/fell.js';
import './public/morning.js';
import { measured } from './samples.mjs';
const K = globalThis.Morning, near = (ms, iso, min = 3) => assert.ok(Math.abs(ms - Date.parse(iso)) <= min * 6e4, `${new Date(ms).toISOString()} is not near ${iso}`);
test('sun times', () => {
  // Equinox at the equator on the prime meridian: a 12 hour day around 12:07 UTC.
  const e = K.sun('2026-03-20', 0, 0); near(e.rise, '2026-03-20T06:04Z'); near(e.set, '2026-03-20T18:11Z');
  const w = K.sun('2026-12-21', 40, -105); assert.ok(w.light < w.rise && w.rise < w.set && w.set < w.dark); near(w.set - w.rise, new Date(9.33 * 36e5).toISOString(), 4);
  assert.equal(new Date(w.rise).toLocaleDateString('en-CA', { timeZone: 'America/Denver' }), '2026-12-21');
  assert.equal(K.sun('2026-12-21', 75, 0).rise, null);
});
test('last night runs from 6 PM to 6 AM, stops at now, and stays last night in the evening', () => {
  const tz = 'America/Los_Angeles', n = iso => { const x = K.night(tz, Date.parse(iso)); return [x.from, x.to].map(t => new Date(t).toISOString().slice(5, 16)); };
  assert.deepEqual(n('2026-12-27T15:20Z'), ['12-27T02:00', '12-27T14:00']); assert.deepEqual(n('2026-12-27T12:20Z'), ['12-27T02:00', '12-27T12:00']);
  assert.deepEqual(n('2026-12-28T03:20Z'), ['12-27T02:00', '12-27T14:00']);
});
test('wind direction is the way it blows from, and a swinging wind has none', () => {
  assert.equal(K.compass(350), 'north'); assert.equal(K.compass(225), 'southwest');
  assert.ok(Math.abs(K.heading([350, 10], [10, 10]) % 360) < 1 || K.heading([350, 10], [10, 10]) > 359); assert.equal(K.heading([0, 180], [10, 10]), null);
});
test('a station that missed most of the night is left out', () => {
  const now = Date.parse('2026-12-27T15:20Z'), f = measured('x', now), one = () => K.lastNight(f, 'x', 'America/Los_Angeles', now);
  const s = one(); assert.equal(s.stations.length, 1); assert.ok(Math.abs(s.stations[0].snow - 6) <= .5); assert.equal(K.compass(s.stations[0].dir), 'southwest'); assert.equal(Math.round(s.plan.snow), 12); assert.equal(s.plan.gust, 30);
  for (const k of ['temp', 'depth']) f.stations.s[k].fill(null, 193); assert.equal(one().stations.length, 0);
});
