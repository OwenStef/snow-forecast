import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { saveSeason, season } from './season.mjs';
const S = globalThis.Season;

test('the same place in each list is the same date, leap years included', () => {
  assert.equal(S.at('2026-10-01'), 0); assert.equal(S.at('2028-02-28'), 150); assert.equal(S.at('2028-02-29'), -1); assert.equal(S.at('2028-03-01'), 151); assert.equal(S.at('2027-06-30'), S.DAYS - 1); assert.equal(S.at('2027-07-01'), -1);
  assert.equal(S.label(S.at('2026-12-26')), 'Dec 26'); assert.equal(S.winterOf('2026-12-26'), 2026); assert.equal(S.winterOf('2027-03-01'), 2026); assert.equal(S.winterOf('2027-08-01'), 2026); assert.equal(S.winterOf('2027-10-01'), 2027);
});
const days = (from, n, f) => Array.from({ length: n }, (_, i) => ({ date: new Date(Date.parse(from) + i * 864e5).toISOString().slice(0, 10), ...f(i) }));
test('readings are split into winters, faults are dropped, and normal reaches past today', () => {
  const v = [...days('2025-10-01', 365, i => ({ value: i / 10, median: i / 5 })), ...days('2026-10-01', 80, i => ({ value: i === 40 ? 90 : i === 41 ? -2 : i / 4, median: i / 5 }))], s = S.lists(v, 2026);
  assert.equal(s.now.length, 80); assert.equal(s.now[79], 79 / 4); assert.equal(s.now[40], null); assert.equal(s.now[41], null); assert.equal(s.last[100], 10); assert.equal(s.normal[200], 40);
  assert.equal(S.lists([...days('2026-10-01', 80, () => ({ value: 7 })), { date: '2026-12-26', value: 19 }], 2026).now.length, 80, 'a jump in the newest reading, after days without one');
  assert.equal(S.lists(days('2026-10-01', 9, () => ({ value: 1 })), 2026).normal, null); assert.equal(S.lists(days('2025-10-01', 9, () => ({ value: 1 })), 2026), null);
});
test('the comparison in words', () => {
  assert.equal(S.versus(12.2, 14.4), '15% below'); assert.equal(S.versus(12.2, 9.3), '31% above'); assert.equal(S.versus(9, 4), 'at least double'); assert.equal(S.versus(.4, .1), 'about the same as'); assert.equal(S.versus(5, 0), 'more than'); assert.equal(S.versus(5, 4.9), 'about the same as'); assert.equal(S.versus(5, null), null);
  assert.equal(S.sentence({ now: [12.2], last: [9.3], normal: [14.4] }), 'The water in the snow is 31% above last winter on this date, and 15% below normal.');
  assert.deepEqual(S.ticks(18), [0, 5, 10, 15, 20]); assert.deepEqual(S.ticks(1), [0, 1]);
});
test('a line breaks where a reading is missing', () => assert.equal(S.path([0, 1, null, 2], 2, 272, 100), 'M0.0 100.0L1.0 50.0M3.0 0.0'));
test('a chart without news says so, and draws nothing without a station', () => {
  const f = { water: v => v == null ? '–' : v.toFixed(1), ft: String, away: String, text: String, metric: false }, st = { name: 'Test', elevation: 8000, now: [0, 1], last: [0, .5], normal: null }, file = { made: '2026-10-03T12:00Z', winter: 2026, places: { a: { station: 's', miles: 1 }, b: { station: 'x', miles: 1 } }, stations: { s: st } };
  assert.match(S.draw(file, 'a', f), /too new to have a normal/); assert.doesNotMatch(S.draw(file, 'a', f), /no reading since/); assert.match(S.draw({ ...file, made: '2026-10-20T12:00Z' }, 'a', f), /no reading since Oct 2/);
  assert.equal(S.draw(file, 'b', f), ''); assert.equal(S.draw(file, 'c', f), ''); assert.equal(S.draw(null, 'a', f), '');
});
test('files are written once, used again while new, and kept when the stations fail', async () => {
  const now = Date.parse('2026-12-27T20:00Z'), dir = pathToFileURL(await mkdtemp(tmpdir() + '/season-') + '/'), real = globalThis.fetch, wait = globalThis.setTimeout, asked = [], waits = [];
  const st = { stationTriplet: '1:CA:SNTL', name: 'Test', latitude: 39, longitude: -120, elevation: 8000 }, g = { id: 'x', resorts: [{ id: 'here', lat: 39, lon: -120, mid: 8000 }, { id: 'far', lat: 45, lon: -120, mid: 8000 }] };
  const regions = [g, { ...g, id: 'spots', touring: true }, { ...g, id: 'japan', abroad: true }], common = { stations: async () => [st] }, none = () => Promise.reject(Error('404')), stored = async () => JSON.parse(await readFile(new URL('season-x.json', dir), 'utf8'));
  globalThis.fetch = async u => { asked.push(String(u)); return new Response(JSON.stringify([{ stationTriplet: st.stationTriplet, data: [{ values: days('2025-10-01', 452, i => ({ value: 5, median: 6 })) }] }])); };
  try {
    assert.deepEqual(await saveSeason(regions, common, dir, { now, live: none }), ['x']); assert.equal(asked.length, 1); assert.match(asked[0], /beginDate=2025-10-01&endDate=2026-12-27/);
    const f = await stored(); assert.deepEqual(Object.keys(f.places), ['here']); assert.equal(f.stations['1:CA:SNTL'].now.length, 87);
    assert.deepEqual(await saveSeason(regions, common, dir, { now: now + 36e5, live: none }), []); assert.equal(asked.length, 1);
    globalThis.fetch = async () => { throw Error('down'); };
    globalThis.setTimeout = (f, ms, ...a) => { waits.push(ms); return wait(f, 0, ...a); }; // the pauses between tries add up to 90 seconds, so only their lengths are checked
    assert.deepEqual(await saveSeason(regions, common, dir, { now: now + 864e5, live: none }), ['x']); assert.equal((await stored()).made, f.made); assert.deepEqual(waits, [3000, 12000, 27000, 48000]);
    globalThis.setTimeout = wait;
    const empty = pathToFileURL(await mkdtemp(tmpdir() + '/season-') + '/');
    assert.deepEqual(await saveSeason(regions, common, empty, { now: now + 36e5, live: async () => JSON.stringify(f) }), []); assert.equal(JSON.parse(await readFile(new URL('season-x.json', empty), 'utf8')).made, f.made, 'taken back from the site');
    assert.deepEqual(await season([{ id: 'dry', resorts: [] }], [st], now), {});
  } finally { globalThis.fetch = real; globalThis.setTimeout = wait; }
});
