import { test } from 'node:test'; import assert from 'node:assert/strict';
import { gaugesFor, map } from './public/pit/weather.mjs'; import { covered, local, mix, noaa, pillow, totals } from './public/pit/local.mjs';
const DAY = 864e5, FROM = Date.UTC(2026, 9, 1), iso = t => new Date(t).toISOString().slice(0, 10);
const fell = (days, d) => { const a = days[iso(Date.parse(d) - DAY)], b = days[d]; return a && b ? +(b.fall - a.fall).toFixed(3) : null; };
async function ask(reply, ...where) { const real = globalThis.fetch, asked = []; globalThis.fetch = async u => { asked.push(String(u)); return { ok: true, json: async () => reply }; }; try { return { got: await local(...where), asked }; } finally { globalThis.fetch = real; } }
const prism = (n, v, elev = 10000 / .3048 / 10) => ({ meta: { elev }, data: Array.from({ length: n }, (_, i) => [iso(FROM + (i + 1) * DAY), v(i)]) });

test('a map entry that ends in the morning counts for the day before', async () => {
  const { got, asked } = await ask(prism(20, i => i === 9 ? 1 : 0), 40, -106, 1000, FROM, FROM + 20 * DAY);
  assert.match(asked[0], /loc=-106\.0000,40\.0000&grid=21&sdate=2026-10-02&edate=2026-10-21/); assert.equal(got.km, 0); assert.match(`${got.credit} ${got.link} ${got.read}`, /^PRISM Group, Oregon State University https:\/\/prism\.oregonstate\.edu 2026-10-21$/);
  assert.equal(fell(got.days, '2026-10-10'), 1); assert.equal(fell(got.days, '2026-10-11'), 0); assert.equal(fell(got.days, '2026-10-01'), 0);
});
test('a point above its map cell gets 4% more per 100 m, and never more than 1,000 m worth', async () => {
  const at = async elev => fell((await ask(prism(20, () => 1), 40, -106, elev, FROM, FROM + 20 * DAY)).got.days, '2026-10-05');
  assert.ok(Math.abs(await at(1500) - Math.exp(.2)) < .002); assert.ok(Math.abs(await at(500) - Math.exp(-.2)) < .002); assert.ok(Math.abs(await at(4000) - Math.exp(.4)) < .002);
});
test('a missing day stays missing, and its amount never lands on another day', () => {
  const t = Date.parse('2026-10-01'), d = totals([[t, 1], [t + DAY, null], [t + 2 * DAY, 2], [t + 3 * DAY, 3]]);
  assert.deepEqual([1, 2, 3, 4].map(n => fell(d, `2026-10-0${n}`)), [1, null, null, 3]);
  const long = totals([[t, 1], [t + DAY, null], [t + 2 * DAY, null], [t + 3 * DAY, 2]]); assert.equal(fell(long, '2026-10-03'), null); assert.equal(fell(long, '2026-10-04'), 2);
});
// Answers for each weather model by name: { precipitation per hour, elevation }, or nothing for a model that does not cover the point.
async function models(by, lat, lon, elev, days = 20, map) {
  const real = globalThis.fetch, asked = []; globalThis.fetch = async u => {
    asked.push(String(u)); const m = by[new URL(u).searchParams.get('models')]; if (!m) return { ok: !!map, json: async () => map };
    const time = Array.from({ length: (days + 1) * 24 }, (_, i) => (FROM + i * 36e5) / 1000); return { ok: true, json: async () => ({ elevation: m.elevation, hourly: { time, precipitation: time.map((_, i) => typeof m.p === 'function' ? m.p(i) : m.p) } }) };
  }; try { return { got: await local(lat, lon, elev, FROM, FROM + days * DAY, 0), asked }; } finally { globalThis.fetch = real; }
}
test('in Canada the weather models are averaged at its height', async () => {
  const { got, asked } = await models({ ecmwf_ifs: { p: 1, elevation: 1000 }, icon_global: { p: 2, elevation: 1000 }, gem_hrdps_continental: { p: 3, elevation: 500 } }, 51, -117, 1000);
  assert.equal(asked.length, 4); assert.equal(got.id, 'models'); assert.equal(got.name, 'Average of 3 weather models'); assert.equal(got.elev, 1000);
  assert.ok(Math.abs(fell(got.days, '2026-10-05') * 25.4 - 24 * (1 + 2 + 3 * Math.exp(.2)) / 3) < .1);
  assert.equal((await models({ gem_hrdps_continental: { p: 1, elevation: 1000 } }, 51, -117, 1000)).got, null);
  assert.equal((await models({ ecmwf_ifs: { p: 1, elevation: 1000 }, icon_global: { p: 2, elevation: 1000 } }, 61, -149, 1000)).got, null, 'without the Canadian model the page keeps its one model');
});
test('a model with a gap sits that day out, and one with many gaps is left out', async () => {
  const gap = await models({ ecmwf_ifs: { p: 1, elevation: 0 }, gem_hrdps_continental: { p: i => i === 100 ? null : 3, elevation: 0 } }, 51, -117, 0);
  assert.ok(Math.abs(fell(gap.got.days, '2026-10-05') * 25.4 - 24) < .1); assert.ok(Math.abs(fell(gap.got.days, '2026-10-06') * 25.4 - 48) < .1);
  const many = await models({ ecmwf_ifs: { p: 1, elevation: 0 }, gem_hrdps_continental: { p: 1, elevation: 0 }, gfs_global: { p: i => i > 200 ? null : 9, elevation: 0 } }, 51, -117, 0);
  assert.equal(many.got.name, 'Average of 2 weather models');
});
test('a map that does not answer leaves the point to the models', async () => {
  const { got } = await models({ ecmwf_ifs: { p: 1, elevation: 0 }, gem_hrdps_continental: { p: 1, elevation: 0 } }, 49, -117, 0); assert.equal(got.id, 'models');
});
test("NOAA's snow on the ground comes back in mm and cm, and moves the winter's snow 30% of the way", async () => {
  const real = globalThis.fetch, px = (layerId, v) => ({ layerId, attributes: { 'Service Pixel Value': v } });
  const reply = results => { globalThis.fetch = async () => ({ ok: true, json: async () => ({ results }) }); };
  try {
    reply([px(3, '0.61'), px(7, '148')]); assert.deepEqual(await noaa(44, -115), { swe: 148, depth: 61 });
    reply([px(3, 'NoData'), px(7, 'NoData')]); assert.equal(await noaa(44, -115), null); reply([]); assert.equal(await noaa(44, -115), null);
  } finally { globalThis.fetch = real; }
  const n = 10 * 24, raw = { elev: 1000, t: Array.from({ length: n }, (_, i) => FROM + i * 36e5), ta: new Array(n).fill(-10), p: new Array(n).fill(1), snow: new Array(n).fill(1) };
  const days = totals(Array.from({ length: 11 }, (_, i) => [FROM + (i - 1) * DAY, 1])), ours = 10 * 25.4;
  assert.ok(Math.abs(mix(raw, days, 1000, { swe: ours }, 0, 1) - 1) < .005); assert.ok(Math.abs(mix(raw, days, 1000, { swe: 0 }, 0, 1) - .7) < .005); assert.ok(Math.abs(mix(raw, days, 1000, { swe: 2 * ours }, 0, 1) - 1.3) < .005);
  assert.equal(mix(raw, days, 1000, { swe: 100 * ours }, 0, 1), 2); assert.equal(mix(raw, days, 1000, null, 0, 1), 1);
});
test('outside a map, over the sea or without any answer there is nothing better', async () => {
  assert.deepEqual([[40, -106], [44.3, -71.3], [47.1, 11.3], [61, -149], [51, -117], [36.7, 137.8]].map(p => covered(...p)), ['prism', 'prism', 'spartacus', null, null, null]);
  assert.equal((await ask({}, 61, -149, 500, FROM, FROM + 20 * DAY)).got, null);
  assert.equal((await ask(prism(20, () => -999, -107507), 49.3, -119, 500, FROM, FROM + 20 * DAY)).got, null);
  assert.equal((await ask(prism(20, i => i > 9 ? -999 : 0), 40, -106, 500, FROM, FROM + 20 * DAY)).got, null);
  assert.equal((await ask({ timestamps: ['2026-10-01T00:00+00:00'], features: [{ properties: { parameters: { RR: { data: [null] } } } }] }, 46.5, 9.9, 500, FROM, FROM + 20 * DAY)).got, null);
});

test('a station pillow shows how far off the snow reckoning is there', () => {
  const n = 10 * 24, raw = { elev: 500, t: Array.from({ length: n }, (_, i) => FROM + i * 36e5), ta: new Array(n).fill(-10), p: new Array(n).fill(1), sn: new Array(n).fill(1) };
  // An inch a day falls and all of it is snow, 9 days with a day before them, and hold of it is left on the pillow.
  const at = hold => ({ elev: 500, days: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [iso(FROM + i * DAY), { fall: i, water: i * hold, avg: 14 }])) }), ours = 24 + 9 * 25.4;
  assert.ok(Math.abs(pillow(raw, at(1), 0) - (9 * 25.4 + 20) / (ours + 20)) < .01); assert.ok(Math.abs(pillow(raw, at(.5), 0) - (4.5 * 25.4 + 20) / (ours + 20)) < .01);
  assert.equal(pillow(raw, at(0), 0), .3); assert.equal(pillow(raw, { elev: 500, days: {} }, 0), 1);
  const old = at(.5); for (let i = 5; i < 10; i++) delete old.days[iso(FROM + i * DAY)].water; assert.equal(pillow(raw, old, 0), 1, 'a pillow that stopped days ago says nothing about today');
});
test('only Alaska is corrected to the snow at its nearest station', () => {
  const n = 240, raw = { elev: 500, t: Array.from({ length: n }, (_, i) => FROM + i * 36e5), ta: new Array(n).fill(-10), p: new Array(n).fill(1), sn: new Array(n).fill(1) };
  const s = { elev: 500, km: 3, days: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [iso(FROM + i * DAY), { fall: i, water: i / 2, avg: 14 }])) }, by = pillow(raw, s, 0); assert.ok(by < .7);
  assert.deepEqual(gaugesFor({ more: 1.12 }, [s], raw, 61, -149.7, 0).map(x => x.more), [1.12 * by, by]); assert.equal(gaugesFor(null, [s], raw, 39.7, -105.9, 0)[0].more, undefined);
  assert.deepEqual(gaugesFor(null, [], raw, 61, -149.7, 0), []); assert.deepEqual(gaugesFor(null, [s], { ...raw, sn: undefined }, 61, -149.7, 0), [s]);
});
test("Austria's map is raised for the snow gauges miss, as when the Alps were scored", async t => {
  const real = globalThis.fetch; t.after(() => { globalThis.fetch = real; }); const now = Date.UTC(2026, 11, 28), from = Date.UTC(2026, 9, 1), days = Array.from({ length: 88 }, (_, i) => new Date(from + i * 864e5).toISOString());
  globalThis.fetch = async () => new Response(JSON.stringify({ timestamps: days, features: [{ properties: { parameters: { RR: { data: days.map(() => 5) } } } }] }));
  const m = await map(47.1, 11.3, 2200, now); assert.equal(m.id, 'spartacus'); assert.equal(m.more, 1.12);
});
