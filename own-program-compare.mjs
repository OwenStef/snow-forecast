// Asks Open-Meteo's own program (running beside this script) and the normal address for the same forecasts, and compares
// every hour. Changes nothing on the site. It stops before the normal address would cost more than BUDGET calls.
// Usage: node own-program-compare.mjs [region ...] [all] [model=ID]. `all` also times the program alone on every region, which costs no calls.
import { mkdir, writeFile } from 'node:fs/promises';
import { blend, dayZero, pick, toBlocks, wall, REGIONS } from './engine.mjs';
import { CALLS, LONG, MODELS as ALL, NEAR } from './places.mjs';
import { fixed, offset } from './own.mjs';

const OWN = 'http://127.0.0.1:8080', SITE = 'https://api.open-meteo.com', BUDGET = 200, M = 0.3048;
const VARS = ['temperature_2m', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m'];
const args = process.argv.slice(2), one = args.find(x => x.startsWith('model='))?.slice(6), MODELS = ALL.filter(m => !one || m.id === one);
const everywhere = args.includes('all'), ids = args.filter(x => x !== 'all' && !x.startsWith('model=')), out = new URL('./own-program-result/', import.meta.url);
await mkdir(out, { recursive: true });

// The same two requests that build() in engine.mjs makes. The program is given the clock as fixed hours, because its own list of
// time zones is out of date (see own.mjs).
const query = (g, long, tz) => {
  const asked = MODELS.filter(m => (!g.abroad || !NEAR.includes(m.id)) && LONG.includes(m.id) === long).map(m => m.id), r = g.resorts;
  return '/v1/forecast?' + new URLSearchParams({
    latitude: r.map(x => x.lat).join(), longitude: r.map(x => x.lon).join(), elevation: r.map(x => Math.round(x.mid * M)).join(),
    hourly: VARS.join(), models: asked.join(), timezone: tz, wind_speed_unit: 'mph', forecast_days: long ? '16' : '14',
  });
};
async function ask(host, g, long) {
  const t = Date.now(), r = await fetch(host + query(g, long, host === OWN ? fixed(offset(g.tz)) ?? g.tz : g.tz), { headers: { 'User-Agent': 'storm-sense/1.0', Connection: 'close' }, signal: AbortSignal.timeout(280000) })
    .catch(e => { throw new Error(`${host}: ${e.message}, ${e.cause?.code ?? ''} ${e.cause?.message ?? ''} after ${Date.now() - t} ms`); });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${text.slice(0, 300)}`);
  return { list: [JSON.parse(text)].flat(), ms: Date.now() - t };
}
const run = async (host, model) => fetch(`${host}/data/${model}/static/meta.json`).then(r => r.json()).then(j => new Date(j.last_run_initialisation_time * 1000).toISOString().slice(5, 16)).catch(e => 'unknown');
const FILES = { ecmwf_ifs025: 'ecmwf_ifs025', ecmwf_aifs025_single: 'ecmwf_aifs025_single', gfs_global: 'ncep_gfs013', ncep_nbm_conus: 'ncep_nbm_conus', gfs_hrrr: 'ncep_hrrr_conus', icon_global: 'dwd_icon', gem_global: 'cmc_gem_gdps', ukmo_global_deterministic_10km: 'ukmo_global_deterministic_10km', meteofrance_arpege_world: 'meteofrance_arpege_world025', jma_gsm: 'jma_gsm', cma_grapes_global: 'cma_grapes_global' };

let spent = 0, failed = false;
for (const id of ids) {
  const g = REGIONS.find(x => x.id === id), cost = g.resorts.length * (one ? 4 / 10 * 16 / 14 : CALLS(g.abroad));
  if (spent + cost > BUDGET) { console.log(`${id}: skipped, it would pass ${BUDGET} calls`); continue; }
  console.log(`\n== ${g.name}, ${g.resorts.length} places`);
  const got = { own: {}, site: {} };
  try {
    for (const long of [true, false].filter(x => MODELS.some(m => LONG.includes(m.id) === x))) {
      const cold = await ask(OWN, g, long); // reads the files, so that the two answers below are made at the same moment
      const [own, site] = await Promise.all([ask(OWN, g, long), ask(SITE, g, long)]);
      console.log(`First time ${cold.ms} ms. ${long ? 'Long' : 'Other'} models: program ${own.ms} ms, normal address ${site.ms} ms`);
      for (const m of MODELS.filter(x => LONG.includes(x.id) === long && (!g.abroad || !NEAR.includes(x.id)))) for (const [k, v] of [['own', own], ['site', site]]) got[k][m.id] = v.list.map(x => ({ h: one ? x.hourly : pick(x.hourly, m.id), offset: x.utc_offset_seconds }));
    }
  } catch (e) { failed = true; console.log(`FAILED ${id}: ${e.message}`); spent += cost; continue; }
  spent += cost;
  await writeFile(new URL(`${id}.json`, out), JSON.stringify(got));
  const now = Date.now(), start = dayZero(now, g.tz), nowWall = wall(now, g.tz), blocks = { own: {}, site: {} };
  for (const m of Object.keys(got.site)) {
    const line = [];
    for (const v of VARS) {
      let n = 0, same = 0, only = 0, max = 0;
      got.site[m].forEach((s, i) => {
        const o = got.own[m][i];
        if (o.h.time.join() !== s.h.time.join() || o.offset !== s.offset) throw new Error('the hours differ');
        s.h.time.forEach((_, k) => {
          const a = o.h[v]?.[k] ?? null, b = s.h[v]?.[k] ?? null;
          if (a === null && b === null) return;
          n++;
          if (a === null || b === null) { only++; return; }
          const d = Math.abs(a - b); max = Math.max(max, d); if (d < 0.051) same++;
        });
      });
      if (!n && v !== 'wind_gusts_10m' && !NEAR.includes(m)) throw new Error(`${m} ${v}: nothing to compare`);
      line.push(`${v} ${same}/${n}${only ? ` (${only} hours in one only)` : ''} max ${max.toFixed(1)}`);
    }
    console.log(`${m} [run: files ${await run('https://openmeteo.s3.amazonaws.com', FILES[m])}, site ${await run(SITE, FILES[m])}]: ${line.join('; ')}`);
    if (line.some(x => !/^\S+ (\d+)\/\1 /.test(x))) for (const k of ['own', 'site']) { // where they differ: the last hour each one covers, and its water by day
      const h = got[k][m][0].h, p = h.precipitation;
      console.log(`  ${k}: until ${h.time[p.findLastIndex(x => x != null)]}, mm by day ${Array.from({ length: 10 }, (_, d) => p.slice(d * 24, d * 24 + 24).reduce((x, y) => x + (y ?? 0), 0).toFixed(1)).join(' ')}`);
    }
    for (const k of ['own', 'site']) blocks[k][m] = got[k][m].map((x, i) => toBlocks(x.h, g.resorts[i], start, nowWall, g.scale, null, g.thaw));
  }
  // What people see: the average mid-mountain snow for each day.
  let n = 0, same = 0, max = 0;
  g.resorts.forEach((r, i) => {
    const [a, b] = ['own', 'site'].map(k => blend(Object.fromEntries(Object.entries(blocks[k]).map(([m, x]) => [m, x[i].snow.mid])), g.weights));
    const tot = x => Array.from({ length: 15 }, (_, d) => (x[d * 2] ?? 0) + (x[d * 2 + 1] ?? 0)), ta = tot(a), tb = tot(b);
    ta.forEach((x, d) => { n++; const e = Math.abs(x - tb[d]); max = Math.max(max, e); if (e < 0.05) same++; });
    console.log(`  ${r.name}: 5 days ${ta.slice(0, 5).reduce((x, y) => x + y).toFixed(1)} in, site ${tb.slice(0, 5).reduce((x, y) => x + y).toFixed(1)} in`);
  });
  console.log(`Average snow by day: ${same} of ${n} within 0.05 in, largest gap ${max.toFixed(2)} in`);
}
console.log(`\nCalls used at the normal address: about ${Math.round(spent)}`);

let bad = 0;
if (everywhere) {
console.log('\n== The program alone, every region');
const t0 = Date.now(); let places = 0;
for (const g of REGIONS) for (const long of [true, false]) {
  try { const r = await ask(OWN, g, long); if (long) places += r.list.length; if (r.ms > 5000) console.log(`${g.id} ${long ? 'long' : 'other'}: ${(r.ms / 1000).toFixed(1)} s`); }
  catch (e) { bad++; console.log(`${g.id} ${long ? 'long' : 'other'}: ${e.message}`); }
}
console.log(`${places} places in ${Math.round((Date.now() - t0) / 1000)} s, ${bad} requests failed`);
}
process.exitCode = failed || bad ? 1 : 0;
