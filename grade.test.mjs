import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises'; import { tmpdir } from 'node:os';
import { gains, gradeGauges, saveForecast, score } from './grade.mjs'; import { BC, EAST, GAUGES, reports, sensors } from './gauges.mjs'; import { REGIONS } from './places.mjs';
const el = (code, values) => ({ stationElement: { elementCode: code }, values: values.map(([date, value]) => ({ date, value })) });
test('a day is its reading minus the day before, and bad readings are dropped', () => {
  const g = gains([{ stationTriplet: 'A', data: [el('PREC', [['2026-12-20', 10], ['2026-12-21', 11.2], ['2026-12-23', 12], ['2026-12-24', 2]]), el('WTEQ', [['2026-12-20', 5], ['2026-12-21', 4.5]])] }]);
  assert.deepEqual(g, { '2026-12-21': { A: [1.2, 0] } }); // no 22nd, so no 23rd; the 24th is a reset; melt counts as no new snow
});
test('scores compare the app with an equal average', () => {
  const lead = (p, n = 7) => Array.from({ length: n }, () => [p, 0]);
  const f = [{ day: '2026-12-21', stations: { A: { app: lead(1), models: { x: lead(1), y: lead(0) } } } }];
  const s = score(f, { '2026-12-21': { A: [1, 0] }, '2026-12-22': { A: [2, 0] }, '2026-12-23': { A: [null, 1] } }, new Set(['2026-12-21', '2026-12-22', '2026-12-23']));
  assert.equal(s.days, 1); assert.equal(s.app[0].miss, 0); assert.equal(s.equal[0].miss, 0.5); assert.equal(s.app[1].miss, 1); assert.equal(s.app[2].n, 0); assert.equal(s.y[0].stormMiss, 1);
});
test('a later refresh replaces the forecast, and keeps stations it did not reach', async () => {
  const dir = await mkdtemp(tmpdir() + '/snow-'), t = (station, v) => ({ station, day: '2026-12-26', app: [v] });
  await saveForecast(dir, [t('A', 1), t('B', 1)]); await saveForecast(dir, [t('A', 2)]);
  const j = JSON.parse(await readFile(dir + '/forecasts/2026-12-26.json')); assert.deepEqual([j.stations.A.app[0], j.stations.B.app[0]], [2, 1]);
});
test('every gauge belongs to a place, once', () => {
  assert.equal(new Set(GAUGES.map(g => g.id)).size, GAUGES.length);
  for (const g of GAUGES) assert.ok(REGIONS.find(r => r.id === g.region)?.resorts.some(r => r.id === g.area) && g.elevation > 0 && g.zone < -4 && g.hour > 0 && g.hour <= 24, g.id);
});
test('a report belongs to the day before it was read, and doubtful ones are left out', () => {
  const at7 = EAST.find(g => g.hour === 7).id, late = EAST.find(g => g.hour === 24).id, row = (STATION, x) => ({ STATION, DATE: '2026-12-21', ...x });
  assert.deepEqual(reports([row(at7, { PRCP: '  254', PRCP_ATTRIBUTES: ',,N', SNOW: '  254', SNOW_ATTRIBUTES: ',,N,0700' }), row(late, { PRCP: '0', PRCP_ATTRIBUTES: 'T,,H,2400' }), row('USX', { PRCP: '9' })]),
    { '2026-12-20': { [at7]: [1, null, 10] }, '2026-12-21': { [late]: [0, null, null] } });
  assert.deepEqual(reports([row(at7, { PRCP: '254', PRCP_ATTRIBUTES: ',I,N', SNOW: '254', SNOW_ATTRIBUTES: ',,N,1700' })]), {});
  assert.deepEqual(reports([row(at7, { PRCP: '0', PRCP_ATTRIBUTES: 'P,,N' })]), {});
});
test('snow sensors are read midnight to midnight, and a gap or melt adds no snow', () => {
  const [a, b] = BC, csv = `DATE(UTC),${a.id} One,${b.id} Two\n2026-12-20 08:00,100,50\n2026-12-21 08:00,125.4,40\n2026-12-22 08:00,,41`;
  assert.deepEqual(sensors(csv, '2026-12-20', '2026-12-21'), { '2026-12-20': { [a.id]: [null, 1, null], [b.id]: [null, 0, null] }, '2026-12-21': { [b.id]: [null, 0.04, null] } });
});
test('the East and British Columbia are scored apart, once a day', async () => {
  const dir = await mkdtemp(tmpdir() + '/snow-'), us = EAST[0].id, bc = BC[0].id, lead = v => Array(7).fill(v);
  await saveForecast(dir, [us, bc].map(station => ({ station, day: '2026-12-20', app: lead([1, 0.5, 8]), models: { x: lead([2, 1, 10]) } })));
  const now = Date.parse('2026-12-27T12:00:00Z'); let asked;
  const s = await gradeGauges(dir, null, now, async (from, to) => { asked = [from, to]; return { '2026-12-20': { [us]: [1, null, 6], [bc]: [null, 0.7, null] } }; });
  assert.deepEqual(asked, ['2026-12-20', '2026-12-25']);
  assert.deepEqual([s.east.water.recent.app[0].miss, s.east.snow.recent.app[0].miss, s.east.snow.recent.equal[0].stormMiss, s.bc.water.recent.app[0].miss, s.bc.water.recent.stations], [0, 2, 4, 0.2, 1]);
  assert.equal(await gradeGauges(dir, s, now + 36e5, () => assert.fail('asked twice in a day')), s);
});
