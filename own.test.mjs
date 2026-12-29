import test from 'node:test'; import assert from 'node:assert/strict';
import { fixed, offset, outdated, OWN, program, REACH, SOONER } from './own.mjs';
import { MODELS, NEAR, REGIONS } from './places.mjs';
// One place's answer: each model has values for the given number of hours ahead.
const answer = (reach, seconds = offset('America/Los_Angeles')) => {
  const first = Math.floor(Date.now() / 36e5) * 36e5 + seconds * 1000, time = Array.from({ length: 400 }, (_, i) => new Date(first + i * 36e5).toISOString().slice(0, 16));
  return { utc_offset_seconds: seconds, hourly: Object.assign({ time }, ...Object.entries(reach).flatMap(([m, h]) => ['precipitation', 'temperature_2m'].map(v => ({ [`${v}_${m}`]: time.map((_, i) => i <= h ? 1 : null) })))) };
};
const tahoe = { id: 'tahoe', name: 'Tahoe', tz: 'America/Los_Angeles' }, ids = ['jma_gsm', 'icon_global'], good = answer({ jma_gsm: 244, icon_global: 172 });
// age = hours since the files changed
async function run({ age = 5, reply = [good, good], status = 200, region = tahoe, host = 'http://own', times = 1 } = {}) {
  const asked = [], said = [], real = globalThis.fetch;
  globalThis.fetch = async url => { asked.push(url); if (typeof reply === 'function' && !url.includes('meta.json')) return Response.json(reply(new URL(url).searchParams.get('timezone'))); return url.includes('meta.json') ? Response.json({ last_run_availability_time: Date.now() / 1000 - age * 3600 }) : Response.json(reply, { status }); };
  try { const ask = program(host, m => said.push(m)); let got; for (let i = 0; i < times; i++) got = await ask(region, `q=1&timezone=${region.tz}`, 2, ids); return { got, asked, said }; } finally { globalThis.fetch = real; }
}
test('regions that use the program exist', () => OWN.forEach(id => assert.ok(REGIONS.some(g => g.id === id), id)));
test('a good answer is used, and the file age is checked once', async () => {
  const { got, asked } = await run({ times: 2 });
  assert.equal(got.length, 2); assert.equal(asked.filter(u => u.includes('meta.json')).length, 2); assert.equal(asked.filter(u => u.startsWith('http://own')).length, 2);
});
test('old files, errors and missing models or places fall back, and it is not asked again', async () => {
  for (const [bad, times] of [[{ age: 20 }, 0], [{ status: 500 }, 1], [{ reply: [good] }, 1],
    [{ reply: [1, 2].map(() => answer({ jma_gsm: 244, icon_global: -1 })) }, 1], [{ reply: [1, 2].map(() => answer({ jma_gsm: 244, icon_global: 100 })) }, 1]]) {
    const { got, asked, said } = await run({ ...bad, times: 3 });
    assert.equal(got, null); assert.equal(asked.filter(u => u.startsWith('http://own')).length, times); assert.equal(said.length, 1); assert.match(said[0], /^::warning::/);
  }
});
test('other regions, or no program, ask nothing', async () => {
  assert.deepEqual((await run({ region: { id: 'nowhere', tz: 'America/Denver' } })).asked, []); assert.deepEqual((await run({ host: '' })).asked, []);
});
test('a model that is missing or stops too soon is noticed, and NBM and HRRR may be empty outside the lower 48', () => {
  assert.deepEqual(Object.keys(REACH).sort(), MODELS.map(m => m.id).sort());
  for (const { id } of MODELS) {
    assert.deepEqual(outdated([answer({ [id]: REACH[id] + 2 })], [id]), []);
    assert.deepEqual(outdated([answer({ [id]: REACH[id] - 2 })], [id]), [id]);
    assert.deepEqual(outdated([answer({ [id]: -1 })], [id]), NEAR.includes(id) ? [] : [id]);
  }
  const cold = answer({ jma_gsm: 244 }); cold.hourly.temperature_2m_jma_gsm.fill(null);
  assert.deepEqual(outdated([cold], ['jma_gsm']), ['jma_gsm']); // rain or snow can't be told without a temperature
});
test('clocks: British Columbia and Alberta stay on summer time, and names have the sign backwards', () => {
  const winter = Date.parse('2026-12-27T18:56:33Z');
  assert.deepEqual(['America/Vancouver', 'America/Edmonton', 'America/Los_Angeles', 'Asia/Tokyo'].map(z => offset(z, winter) / 3600), [-7, -6, -8, 9]);
  assert.deepEqual([-25200, 32400, 19800].map(fixed), ['Etc/GMT+7', 'Etc/GMT-9', null]);
});
test('a wrong clock is asked for again as fixed hours, and falls back if it stays wrong', async () => {
  const right = offset(tahoe.tz), two = s => [1, 2].map(() => answer({ jma_gsm: 244, icon_global: 172 }, s));
  const mended = await run({ reply: tz => two(tz === fixed(right) ? right : right - 3600) });
  assert.equal(mended.got[0].utc_offset_seconds, right); assert.deepEqual(mended.said.filter(x => x.startsWith('::warning')), []);
  const stuck = await run({ reply: () => two(right - 3600) });
  assert.equal(stuck.got, null); assert.match(stuck.said[0], /clock is wrong/);
});
test('extra refreshes are only for regions on the program, and never ask the normal address', async () => {
  for (const [id, hours] of Object.entries(SOONER)) assert.ok(OWN.includes(id) && hours < REGIONS.find(g => g.id === id).every, id);
  const { build } = await import('./engine.mjs'), g = { ...REGIONS.find(x => x.id === 'tahoe'), abroad: true }, asked = [], real = globalThis.fetch;
  globalThis.fetch = async url => { asked.push(new URL(String(url)).host); return new Response('no', { status: 400 }); };
  try { await assert.rejects(build(g, { program: program('http://own', () => {}), ownOnly: true })); } finally { globalThis.fetch = real; }
  assert.ok(!asked.includes('api.open-meteo.com'));
});
test('build asks the program first, then the normal address if it fails', async () => {
  const { build, REGIONS: all } = await import('./engine.mjs'), g = { ...all.find(x => x.id === 'tahoe'), abroad: true }, real = globalThis.fetch; // abroad: skips the US-only sources
  const zone = offset(g.tz), time = Array.from({ length: 420 }, (_, i) => new Date(Date.now() + zone * 1000 - 864e5 + i * 36e5).toISOString().slice(0, 13) + ':00'), full = v => time.map(() => v);
  const reply = url => Response.json(g.resorts.map(() => ({ utc_offset_seconds: zone, hourly: Object.assign({ time }, ...new URL(url).searchParams.get('models').split(',').map(m => ({ [`precipitation_${m}`]: full(1), [`temperature_2m_${m}`]: full(-5) }))) })));
  try {
    for (const good of [true, false]) {
      const asked = [];
      globalThis.fetch = async url => { url = String(url); asked.push(new URL(url).host); return url.includes('meta.json') ? Response.json({ last_run_availability_time: Date.now() / 1000 }) : url.startsWith('http://own') && !good ? new Response('no', { status: 500 }) : reply(url); };
      const d = await build(g, { program: program('http://own', () => {}) });
      assert.equal(d.sources.filter(s => s.ok).length, 9);
      assert.equal(asked.filter(h => h === 'own').length, good ? 2 : 1); assert.equal(asked.filter(h => h === 'api.open-meteo.com').length, good ? 0 : 2);
    }
  } finally { globalThis.fetch = real; }
});
