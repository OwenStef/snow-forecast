import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { nextDay } from './engine.mjs';
import { HOURS, fell, keepEvening } from './fell.mjs';
const F = globalThis.Fell, HOUR = 36e5;

test('new snow is each day\'s rise, and settling does not take it away', () => {
  const depth = Array.from({ length: 73 }, (_, i) => i <= 24 ? 10 + i / 2 : i <= 48 ? 22 - (i - 24) / 6 : 18 + (i - 48) / 4);
  assert.ok(Math.abs(F.rise(depth, 0, 72) - 18) < 1.5); assert.ok(Math.abs(F.rise(depth, 48, 72) - 6) < 1);
  assert.equal(F.rise(depth, 24, 48), 0); assert.equal(F.rise(depth.map((v, i) => i > 46 && i < 50 ? null : v), 0, 72), null);
});
test('a bad echo is dropped and hours line up in standard time', () => {
  const from = Date.parse('2026-07-01T08:00Z'), at = h => new Date(Date.parse('2026-07-01T00:00Z') + h * HOUR).toISOString().slice(0, 16).replace('T', ' ');
  const s = F.series([{ stationElement: { elementCode: 'SNWD' }, values: Array.from({ length: 10 }, (_, h) => ({ date: at(h), value: h === 5 ? 190 : 30 })) }], -8, from, 12);
  assert.equal(s.depth[0], 30); assert.equal(s.depth[5], null); assert.equal(s.depth[10], null); assert.equal(s.temp, undefined);
});
test('a forecast with hours missing is not passed off as a total', () => {
  assert.equal(F.planned(Array(24).fill(.5), 0, 24), 12); assert.equal(F.planned(Array(24).fill(.5).fill(null, 0, 6), 0, 24), null); assert.equal(F.planned(null, 0, 24), null);
});
test('tomorrow\'s hours are split at the station\'s midnight and use its height', () => {
  const first = Date.parse('2026-12-28T08:00Z'), time = Array.from({ length: 72 }, (_, i) => new Date(Date.parse('2026-12-27T00:00Z') + i * HOUR).toISOString().slice(0, 16));
  const h = { time, precipitation: time.map((_, i) => i === 25 ? 25.4 : 0), temperature_2m: time.map(() => 1.5), wind_gusts_10m: time.map(() => 20) }; // the hour that ends at 1am, given in UTC-8
  const low = nextDay([['a', h, -8 * 3600]], 8000, 6000, first, false), high = nextDay([['a', h, -8 * 3600]], 8000, 10000, first, false);
  assert.equal(low.water[0], 1); assert.equal(low.snow[0], 0); assert.ok(high.snow[0] > 9); assert.equal(low.water[1], 0); assert.equal(low.gust[3], 20);
  assert.equal(nextDay([['a', h, -8 * 3600]], 8000, 10000, first, false, .7).water[0], .7);
});
test('measured and saved forecasts meet in one file', async () => {
  const now = Date.parse('2026-12-29T15:20Z'), dir = await mkdtemp(tmpdir() + '/fell-'), real = globalThis.fetch;
  const st = { stationTriplet: '1:CA:SNTL', name: 'Test', latitude: 39, longitude: -120, elevation: 8000, dataTimeZone: -8 };
  for (const d of ['2026-12-28', '2026-12-29']) await keepEvening(dir, { here: { station: st.stationTriplet, from: d + 'T08:00:00.000Z', snow: Array(24).fill(1), water: Array(24).fill(.1), gust: Array(24).fill(30) } });
  const local = i => new Date(now - now % HOUR - (HOURS - 1 - i) * HOUR - 8 * HOUR).toISOString().slice(0, 16).replace('T', ' ');
  globalThis.fetch = async () => new Response(JSON.stringify([{ stationTriplet: st.stationTriplet, data: [['SNWD', i => 50 + i / 2], ['PREC', i => i / 20], ['TOBS', () => 20]].map(([elementCode, f]) => ({ stationElement: { elementCode }, values: Array.from({ length: HOURS }, (_, i) => ({ date: local(i), value: f(i) })) })) }]));
  try {
    const out = await fell([{ id: 'x', resorts: [{ id: 'here', lat: 39, lon: -120, mid: 8000 }] }, { id: 'japan', abroad: true, resorts: [] }], { stations: async () => [st] }, dir, now);
    assert.deepEqual(Object.keys(out), ['x']);
    const c = F.compare(out.x, 'here', now); assert.equal(new Date(c.at).toISOString(), '2026-12-29T15:00:00.000Z');
    assert.ok(Math.abs(c.rows[0].snow - 12) <= .5); assert.ok(Math.abs(c.rows[0].water - 1.2) < .06); assert.equal(c.rows[0].snowPlan, 24); assert.ok(Math.abs(c.rows[0].waterPlan - 2.4) < .01);
    assert.equal(c.rows[1].snowPlan, null, 'two days ago was not saved'); assert.ok(Math.abs(c.rows[3].snow - 84) <= 3);
    assert.equal(F.compare(out.x, 'here', now + 13 * HOUR), null, 'too old to show');
  } finally { globalThis.fetch = real; }
});
