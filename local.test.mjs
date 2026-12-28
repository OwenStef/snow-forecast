import { test } from 'node:test'; import assert from 'node:assert/strict';
import { covered, local, totals } from './public/pit/local.mjs';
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
test('outside a map, over the sea or without an answer there is no local source', async () => {
  assert.deepEqual([[40, -106], [44.3, -71.3], [47.1, 11.3], [61, -149], [51, -117], [36.7, 137.8]].map(p => covered(...p)), ['prism', 'prism', 'spartacus', null, null, null]);
  assert.equal((await ask({}, 61, -149, 500, FROM, FROM + 20 * DAY)).asked.length, 0);
  assert.equal((await ask(prism(20, () => -999, -107507), 49.3, -119, 500, FROM, FROM + 20 * DAY)).got, null);
  assert.equal((await ask(prism(20, i => i > 9 ? -999 : 0), 40, -106, 500, FROM, FROM + 20 * DAY)).got, null);
  assert.equal((await ask({ timestamps: ['2026-10-01T00:00+00:00'], features: [{ properties: { parameters: { RR: { data: [null] } } } }] }, 46.5, 9.9, 500, FROM, FROM + 20 * DAY)).got, null);
});
