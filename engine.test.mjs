import test from 'node:test'; import assert from 'node:assert/strict';
import { BLOCKS, REGIONS, reading, due, blend, nextStationDay, stationDays, weight, pick, inside, average, gustWeight, lowWeight, highs, dayZero, nwsSnow, nwsDrop, snowInches, toBlocks, byHour, wall, wetBulb } from './engine.mjs';
import { MODELS, WEIGHTS, GUSTS, LOWS, HIGHS, AIR, CALLS, GUIDES } from './places.mjs';
import { SPOTS, STATES } from './spots.mjs';
const TZ = 'America/Los_Angeles', H = 3600e3, now = Date.parse('2026-12-25T14:00:00Z'), start = dayZero(now, TZ); // 6am in Tahoe
const R = { base: 6000, mid: 7500, summit: 9000 };
const hours = (n, p, c) => ({ time: Array.from({ length: n }, (_, i) => new Date(start + i * H).toISOString().slice(0, 16)), precipitation: Array(n).fill(p), temperature_2m: Array(n).fill(c) });
test('day starts at 6am local, and 3am belongs to the night before', () => {
  assert.equal(new Date(start).toISOString(), '2026-12-25T06:00:00.000Z');
  assert.equal(new Date(dayZero(now - 3 * H, TZ)).toISOString(), '2026-12-24T06:00:00.000Z');
});
test('snow depends on temperature', () => { assert.equal(snowInches(25.4, 5), 0); assert.equal(snowInches(25.4, 0), 10); assert.ok(snowInches(25.4, -10) > 15); });
test('snow near freezing counts as wetter in the East, Midwest and eastern Canada, and cold snow is unchanged', () => {
  assert.equal(snowInches(25.4, 0, true), 9); assert.equal(snowInches(25.4, 2, true), 0); assert.ok(snowInches(25.4, 2) > 0);
  for (const t of [-20, -8, -3]) assert.equal(snowInches(25.4, t, true), snowInches(25.4, t)); assert.ok(Math.abs(snowInches(25.4, -2.999, true) - snowInches(25.4, -3)) < .01);
  assert.deepEqual(REGIONS.filter(g => g.thaw).map(g => g.id).sort(), ['bc-new-england', 'canada-east', 'mid-atlantic', 'midwest', 'new-england', 'new-york', 'vermont']);
  const h = hours(24, 2.54, 0), old = toBlocks(h, R, start, wall(now, TZ)), wet = toBlocks(h, R, start, wall(now, TZ), 1, null, true), by = byHour([['a', h, wet]], R, start, wall(now, TZ), null, 1, null, null, true);
  assert.ok(Math.abs(wet.snow.mid[0] / old.snow.mid[0] - .9) < .01); assert.equal(wet.liquid[0], old.liquid[0]); assert.equal(by.rain, 2);
  assert.ok(Math.abs(by.snow.mid.slice(0, 12).reduce((x, y) => x + y, 0) - wet.snow.mid[0]) < .15);
});
test('hours land in the right block, and a partial block is blank', () => {
  const b = toBlocks(hours(31, 2.54, 0), R, start, wall(now, TZ)); // 30 whole hours
  assert.ok(Math.abs(b.snow.mid[0] - 12) < .01); assert.ok(Math.abs(b.snow.mid[1] - 12) < .01); assert.equal(b.snow.mid[2], null);
  assert.ok(b.snow.base[0] < b.snow.mid[0] && b.snow.summit[0] > b.snow.mid[0]);
});
test('humidity lowers the snow level and changes nothing else', () => {
  assert.ok(Math.abs(wetBulb(0, 100, 5000)) < .001); assert.ok(Math.abs(wetBulb(2, 60, 4921) + .757) < .01);
  const at = Date.parse('2026-12-25T14:00:00Z'), layer = (value, d) => ({ values: [{ validTime: new Date(at).toISOString().replace('.000Z', '+00:00') + '/' + d, value }] });
  const grid = (rh, more) => ({ elevation: { value: 2286 }, temperature: layer(2, 'P1D'), relativeHumidity: layer(rh, 'PT12H'), ...more }), drop = nwsDrop(grid(80), start, TZ);
  assert.ok(drop[0] > 1 && drop[0] < 1.6); assert.equal(drop[11], drop[0]); assert.equal(drop[12], null); assert.equal(drop.length, BLOCKS * 12);
  assert.ok(nwsDrop(grid(100), start, TZ)[0] < .001); assert.equal(nwsDrop(grid(5), start, TZ)[0], 3); assert.equal(nwsDrop({}, start, TZ)[0], null); assert.equal(nwsDrop(grid(80, { elevation: null }), start, TZ)[0], null);
  const h = hours(25, 1, 2), dry = toBlocks(h, R, start, wall(now, TZ)), wet = toBlocks(h, R, start, wall(now, TZ), 1, drop);
  assert.equal(dry.level[0], 8000); assert.equal(wet.level[0], Math.round((7500 + (1 - drop[0]) / .0065 / .3048) / 100) * 100); assert.equal(wet.level[1], 8000); // no humidity that night: the line as before
  assert.deepEqual({ ...wet, level: 0 }, { ...dry, level: 0 });
  const a = byHour([['gfs_global', h, dry]], R, start, wall(now, TZ), 'west'), b = byHour([['gfs_global', h, dry]], R, start, wall(now, TZ), 'west', 1, drop);
  assert.equal(b.level[3], wet.level[0]); assert.equal(b.level[14], a.level[14]); assert.deepEqual({ ...b, level: 0 }, { ...a, level: 0 });
});
test('NWS amounts keep their total', () => {
  const s = nwsSnow({ values: [{ validTime: '2026-12-25T14:00:00+00:00/P1D', value: 254 }] }, start, now, TZ);
  assert.ok(Math.abs(s[0] + s[1] - 10) < .02); assert.equal(s[2], null);
});
test('average skips models with no value', () => { const a = Array(BLOCKS).fill(null), b = [...a]; a[0] = 2; b[0] = 4; a[1] = 3; assert.deepEqual(average([a, b]).slice(0, 3), [3, 3, null]); });
test('resort ids are unique', () => { const ids = REGIONS.flatMap(g => [g.id, ...g.resorts.map(r => r.id)]); assert.equal(new Set(ids).size, ids.length); });
test('places make sense', () => { for (const g of REGIONS) { assert.doesNotThrow(() => wall(now, g.tz)); for (const r of g.resorts) assert.ok(/^[a-z-]+$/.test(r.id) && Math.abs(r.lat) < 90 && Math.abs(r.lon) < 180 && r.base <= r.summit && r.summit < 14500, r.name); } });
test('daily forecast calls stay under the free limit', () => {
  const calls = REGIONS.reduce((n, g) => n + g.resorts.length * CALLS(g.abroad) * 24 / g.every, 0);
  assert.ok(calls + 1400 < 9500, `${Math.round(calls)} plus 1,400 for storm odds`);
});
test('the West refreshes every time, other regions once per slot, before the lifts open', () => {
  const at = s => Date.parse(s), old = (s, g = {}) => ({ made: s, resorts: g.resorts, thaw: g.thaw }), west = REGIONS.find(g => g.id === 'tahoe'), japan = REGIONS.find(g => g.id === 'hokkaido'), east = REGIONS.find(g => g.id === 'vermont');
  assert.ok(due(west, old('2026-12-25T13:00:00Z', west), at('2026-12-25T14:00:00Z'))); assert.ok(due(japan, null, now));
  assert.ok(!due(japan, old('2026-12-25T07:00:00Z', japan), at('2026-12-25T17:59:00Z'))); // 4pm to 2:59am in Japan
  assert.ok(due(japan, old('2026-12-25T07:00:00Z', japan), at('2026-12-25T18:01:00Z'))); // 3:01am
  assert.ok(due(japan, { made: '2026-12-25T07:00:00Z', resorts: japan.resorts.slice(1) }, at('2026-12-25T08:00:00Z'))); // a new ski area
  for (const g of [japan, east]) { // at most 24 / every fetches a day, however often it is asked
    let n = 0, last = old('2026-12-20T00:00:00Z', g);
    for (let t = at('2026-12-20T00:00:00Z'); t < at('2026-12-30T00:00:00Z'); t += H) if (due(g, last, t)) { n++; last = old(new Date(t).toISOString(), g); }
    assert.equal(n, 10 * 24 / g.every);
  }
});
test('point in polygon', () => { const g = { type: 'Polygon', coordinates: [[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]] }; assert.ok(inside({ lat: 1, lon: 1 }, g)); assert.ok(!inside({ lat: 3, lon: 1 }, g)); });
test('combined responses split by model', () => { const h = pick({ time: ['t'], precipitation_a: [1], precipitation_a_b: [2] }, 'a'); assert.deepEqual([h.time, h.precipitation], [['t'], [1]]); });
test('western average leans on the better models through day 4 only', () => {
  const a = Array(BLOCKS).fill(4), b = Array(BLOCKS).fill(0), w = blend({ ncep_nbm_conus: a, jma_gsm: b }, 'west');
  assert.ok(w[0] > 3 && w[7] > 3); assert.equal(w[8], 2); assert.equal(blend({ ncep_nbm_conus: a, jma_gsm: b }, null)[0], 2);
  assert.equal(blend({ ncep_nbm_conus: Array(BLOCKS).fill(null), jma_gsm: a }, 'west')[0], 4); // a missing model does not drag it down
  assert.equal(blend({ jma_gsm: Array(BLOCKS).fill(null) }, 'west')[0], null);
});
test('every model has a weight', () => { for (const m of MODELS) for (const [list, w] of Object.entries(WEIGHTS)) for (const d of [1, 2]) assert.ok(w[m.id] && weight(m.id, d, list) > 0, `${list} ${m.id}`); });
test('gusts lean on their better models through day 3, only where that was checked', () => {
  const a = Array(BLOCKS).fill(40), b = Array(BLOCKS).fill(20), g = blend({ ncep_nbm_conus: a, gfs_global: b, jma_gsm: Array(BLOCKS).fill(null) }, 'west', gustWeight);
  assert.ok(g[0] > 36 && g[5] > 36); assert.equal(g[6], 30); assert.equal(blend({ gfs_global: b }, 'west', gustWeight)[0], 20);
  for (const id of ['northeast', 'canada-bc', null]) assert.equal(blend({ ncep_nbm_conus: a, gfs_global: b }, id, gustWeight)[0], 30, id);
  for (const id of Object.keys(GUSTS)) assert.ok(MODELS.some(m => m.id === id), id);
});
test('lows lean on their better models, through the last day that was checked', () => {
  const a = Array(BLOCKS).fill(20), b = Array(BLOCKS).fill(10), g = blend({ ncep_nbm_conus: a, ukmo_global_deterministic_10km: b }, 'west', lowWeight);
  assert.ok(g[0] > 18 && g[13] > 18); assert.equal(g[14], 15);
  for (const id of ['alaska', null]) assert.equal(blend({ ncep_nbm_conus: a, ukmo_global_deterministic_10km: b }, id, lowWeight)[0], 15, id);
  const m = blend({ ncep_nbm_conus: a, ukmo_global_deterministic_10km: b }, 'midwest', lowWeight); assert.ok(m[5] > 18); assert.equal(m[6], 15);
  assert.deepEqual(Object.keys(LOWS).sort(), MODELS.map(m => m.id).sort());
});
test('daytime highs are raised where that was checked, and nights are not', () => {
  const by = { ncep_nbm_conus: Array(BLOCKS).fill(30), jma_gsm: Array(BLOCKS).fill(20) }, g = highs(by, 'west');
  assert.ok(g[0] > 29.6 && g[12] > 29.6); assert.equal(g[1], 25);
  // In the West a wide gap between high and low raises the high more, through day 5. Elsewhere, and later, the same amount goes on every day.
  const flat = highs(by, 'west', Array(BLOCKS).fill(24)), clear = highs(by, 'west', Array.from({ length: BLOCKS }, (_, b) => b % 2 ? 0 : 20));
  assert.ok(flat[0] < g[0] && clear[0] > g[0] + 0.8 && clear[8] === clear[0]); assert.equal(clear[10], g[10]); assert.equal(highs(by, 'west', Array(BLOCKS).fill(null))[0], g[0]);
  assert.equal(highs(by, 'northeast', Array(BLOCKS).fill(0))[0], highs(by, 'northeast')[0]);
  assert.equal(g[14], 25); assert.equal(highs({ a: Array(BLOCKS).fill(null) }, 'west')[0], null);
  for (const id of ['canada-bc', 'canada-alberta', null]) assert.equal(highs(by, id)[0], 25, id);
  assert.ok(highs(by, 'northeast')[8] > 26); assert.equal(highs(by, 'northeast')[10], 25);
  const air = Object.fromEntries(REGIONS.map(g => [g.id, g.air])); assert.deepEqual([air.vermont, air['bc-new-england'], air['bc-utah'], air['canada-east'], air.hokkaido, air['bc-alaska']], ['northeast', 'northeast', 'west', null, null, 'alaska']);
  for (const g of REGIONS) assert.ok(g.air === null || AIR[g.air], g.id);
  for (const m of MODELS) assert.ok(HIGHS[m.id] > 0, m.id);
});
test('hourly gusts use the same weights', () => {
  const start = Date.parse('2026-12-28T00:00Z'), time = Array.from({ length: 24 * 5 }, (_, i) => new Date(start + (i + 1) * 3600000).toISOString().slice(0, 16)), resort = { base: 6000, mid: 7000, summit: 8000 };
  const h = v => ({ time, precipitation: time.map(() => 0), temperature_2m: time.map(() => 0), wind_gusts_10m: time.map(() => v) }), blocks = { snow: { mid: Array(BLOCKS).fill(0) } };
  const list = [['ncep_nbm_conus', h(40), blocks], ['gfs_global', h(20), blocks]], hours = w => byHour(list, resort, start, start, w).gust;
  assert.ok(hours('west')[0] > 36 && hours('west')[71] > 36); assert.equal(hours('west')[72], 30); assert.equal(hours(null)[0], 30);
});
test('British Columbia and Alaska lean on their better models on day 1 only', () => {
  const a = Array(BLOCKS).fill(4), b = Array(BLOCKS).fill(0), find = id => REGIONS.find(g => g.id === id).weights;
  for (const id of ['canada-bc', 'alaska', 'bc-alaska']) { const w = blend({ ukmo_global_deterministic_10km: a, jma_gsm: b }, find(id)); assert.ok(w[0] > 2.5 && w[1] > 2.5, id); assert.equal(w[2], 2); assert.equal(w[8], 2); }
  for (const id of ['canada-alberta', 'canada-east', 'vermont', 'midwest', 'hokkaido', 'austria', 'bc-new-england']) assert.equal(find(id), null, id);
  for (const id of ['tahoe', 'bc-utah']) assert.equal(find(id), 'west', id);
});
test('station days run midnight to midnight standard time', () => {
  const first = nextStationDay(Date.parse('2026-12-25T23:00:00Z')); // 3pm Pacific
  assert.equal(new Date(first).toISOString(), '2026-12-26T08:00:00.000Z');
  assert.equal(new Date(nextStationDay(Date.parse('2026-12-26T07:59:00Z'))).toISOString(), '2026-12-26T08:00:00.000Z');
  // Mountain time (UTC-7): hours are stamped at their end, so the first hour of the day ends at 2am local
  const h = { time: Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 26) + i * H).toISOString().slice(0, 16)), precipitation: Array.from({ length: 60 }, (_, i) => i === 2 ? 25.4 : i === 1 ? 99 : 0), temperature_2m: Array(60).fill(-5) };
  const d = stationDays(h, -7 * 3600, 7000, 7000, first);
  assert.deepEqual(d[0], [1, 1]); assert.deepEqual(d[1], [0, 0]); assert.equal(d[2], null);
  const f = stationDays(h, -7 * 3600, 7000, 7000, first, true); assert.ok(f[0][2] >= 10 && f[1][2] === 0); // with new snow
  assert.equal(new Date(nextStationDay(Date.parse('2026-12-26T13:00:00Z'), -5 - 7)).toISOString(), '2026-12-27T12:00:00.000Z'); // read at 7am Eastern
});
test('station readings are recent, in real time, with the change over 24 hours', () => {
  const el = (c, v) => ({ stationElement: { elementCode: c }, values: v }), at = Date.parse('2026-12-27T05:30:00Z'); // 9:30pm in station time, UTC-8
  const d = [el('TOBS', [{ date: '2026-12-26 09:00', value: 30 }, { date: '2026-12-26 21:00', value: 12.4 }]), el('SNWD', [{ date: '2026-12-25 21:00', value: 24 }, { date: '2026-12-26 21:00', value: 29 }])];
  assert.deepEqual(reading(d, -8, at), { at: '2026-12-27T05:00:00.000Z', temp: 12, low: 12, high: 30, depth: 29, day: 5 });
  assert.equal(reading(d, -8, at + 20 * H), null);
});
test('names work in the widgets, which split lists at commas and take the first match', () => {
  const all = REGIONS.flatMap(g => g.resorts); assert.ok(all.every(r => !r.name.includes(',')));
  const kinds = REGIONS.map(g => !!g.touring); assert.ok(kinds.lastIndexOf(false) < kinds.indexOf(true));
});
test('Alaska is scaled down for every model, and a change of scale makes a region due', () => {
  const g = REGIONS.find(x => x.id === 'alaska'), h = hours(24, 2.54, 0), full = toBlocks(h, R, start, wall(now, TZ)), cut = toBlocks(h, R, start, wall(now, TZ), g.scale);
  assert.ok(Math.abs(cut.snow.mid[0] / full.snow.mid[0] - 0.7) < .01 && Math.abs(cut.liquid[0] / full.liquid[0] - 0.7) < .02); assert.equal(cut.hi[0], full.hi[0]);
  const old = { made: new Date(now).toISOString(), resorts: g.resorts }, west = REGIONS.find(x => x.id === 'vermont');
  assert.ok(due(g, old, now)); assert.ok(!due(g, { ...old, scale: 0.7 }, now)); assert.ok(!due(west, { ...old, thaw: true, resorts: west.resorts }, now) && due(west, { ...old, resorts: west.resorts }, now));
});
test('every guide link belongs to a backcountry spot', () => { const ids = REGIONS.filter(g => g.touring).flatMap(g => g.resorts.map(r => r.id)); for (const [id, [, url]] of Object.entries(GUIDES)) assert.ok(ids.includes(id) && url.startsWith('https://'), id); });
test('western model weights stay in the West', () => {
  for (const id of ['bc-alaska', 'bc-new-england', 'new-england', 'alaska']) assert.ok(!REGIONS.find(g => g.id === id).west, id);
  for (const id of ['bc-utah', 'tahoe']) assert.ok(REGIONS.find(g => g.id === id).west, id);
});
test('every touring spot has its details, and its parking is near it', () => {
  const all = REGIONS.filter(g => g.touring).flatMap(g => g.resorts); assert.deepEqual(Object.keys(SPOTS).sort(), all.map(r => r.id).sort());
  for (const r of all) {
    const s = SPOTS[r.id], links = [s.road, s.land, s.classes, s.guide?.[0], s.report?.[0], s.group?.[1]].filter(Boolean);
    assert.ok(STATES[s.state] && links.length && links.every(u => /^https:\/\/\S+$/.test(u)) && (s.facts ?? []).length <= 3, r.id);
    assert.ok(!s.source || /^https:\/\/\S+$/.test(s.source), r.id);
    // Winter driving ends far from these; the page says how far. Any other lot this far away is probably a wrong point.
    const far = ['ebbetts-pass', 'trial-lake', 'katahdin-chimney-pond', 'washington-pass', 'broken-top', 'buffalo-pass', 'wolf-creek-pass-ut', 'mount-marcy'];
    if (s.start) { const miles = Math.hypot(s.start[1] - r.lat, (s.start[2] - r.lon) * Math.cos(r.lat * Math.PI / 180)) * 69; assert.ok(miles < (far.includes(r.id) ? 12.5 : 5), `${r.id}: parking is ${miles.toFixed(1)} miles from the spot`); }
    for (const k of ['park', 'plowed', 'permit']) assert.ok(!/\.$/.test(s[k] ?? ''), `${r.id}: the page adds the final period to ${k}`);
  }
});
