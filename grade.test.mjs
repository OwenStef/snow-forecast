import test from 'node:test'; import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises'; import { tmpdir } from 'node:os';
import { gains, saveForecast, score } from './grade.mjs';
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
