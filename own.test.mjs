import test from 'node:test'; import assert from 'node:assert/strict';
import { empty, OWN, program } from './own.mjs';
import { REGIONS } from './places.mjs';
const tahoe = { id: 'tahoe', name: 'Tahoe' }, answer = { hourly: { time: ['t'], precipitation_a: [0], precipitation_b: [1] } };
// age = hours since the files changed
async function run({ age = 5, reply = [answer, answer], status = 200, region = tahoe, host = 'http://own', times = 1 } = {}) {
  const asked = [], said = [], real = globalThis.fetch;
  globalThis.fetch = async url => { asked.push(url); return url.includes('meta.json') ? Response.json({ last_run_availability_time: Date.now() / 1000 - age * 3600 }) : Response.json(reply, { status }); };
  try { const ask = program(host, m => said.push(m)); let got; for (let i = 0; i < times; i++) got = await ask(region, 'q=1', 2, ['a', 'b']); return { got, asked, said }; } finally { globalThis.fetch = real; }
}
test('regions that use the program exist', () => OWN.forEach(id => assert.ok(REGIONS.some(g => g.id === id), id)));
test('a good answer is used, and the file age is checked once', async () => {
  const { got, asked } = await run({ times: 2 });
  assert.equal(got.length, 2); assert.equal(asked.filter(u => u.includes('meta.json')).length, 2); assert.equal(asked.filter(u => u.startsWith('http://own')).length, 2);
});
test('old files, errors and missing models or places fall back, and it is not asked again', async () => {
  for (const [bad, times] of [[{ age: 20 }, 0], [{ status: 500 }, 1], [{ reply: [answer] }, 1], [{ reply: [1, 2].map(() => ({ hourly: { precipitation_a: [0], precipitation_b: [null] } })) }, 1]]) {
    const { got, asked, said } = await run({ ...bad, times: 3 });
    assert.equal(got, null); assert.equal(asked.filter(u => u.startsWith('http://own')).length, times); assert.equal(said.length, 1); assert.match(said[0], /^::warning::/);
  }
});
test('other regions, or no program, ask nothing', async () => {
  assert.deepEqual((await run({ region: { id: 'utah' } })).asked, []); assert.deepEqual((await run({ host: '' })).asked, []);
});
test('NBM and HRRR may be empty outside the lower 48', () => assert.deepEqual(empty([{ hourly: { precipitation_gfs_hrrr: [null], precipitation_jma_gsm: [null] } }], ['gfs_hrrr', 'jma_gsm']), ['jma_gsm']));
test('build asks the program first, then the normal address if it fails', async () => {
  const { build, REGIONS: all } = await import('./engine.mjs'), g = { ...all.find(x => x.id === 'tahoe'), abroad: true }, real = globalThis.fetch; // abroad: skips the US-only sources
  const time = Array.from({ length: 200 }, (_, i) => new Date(Date.now() - 864e5 + i * 36e5).toISOString().slice(0, 13) + ':00'), full = v => time.map(() => v);
  const reply = url => Response.json(g.resorts.map(() => ({ utc_offset_seconds: 0, hourly: Object.assign({ time }, ...new URL(url).searchParams.get('models').split(',').map(m => ({ [`precipitation_${m}`]: full(1), [`temperature_2m_${m}`]: full(-5) }))) })));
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
