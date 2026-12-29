// Forecasts from Open-Meteo's own program, which the refresh runs beside this code (forecast.yml). It reads the files
// Open-Meteo publishes free on Amazon, so it costs none of the daily limit. The answers match the normal address
// exactly (compared on 2026-12-27 with own-program-compare.mjs).
// Whenever anything looks wrong this gives up for the rest of the refresh, and build() asks the normal address as
// before. That costs no more than it did before the switch, as long as `every` in places.mjs still fits the limit.
import { NEAR, REGIONS } from './places.mjs';
import { wall } from './clock.mjs';

// Regions that use the program: all of them since 2026-12-29, after two days with Tahoe alone. To put one back on the
// normal address, leave it out here.
export const OWN = REGIONS.map(g => g.id);
// Hours between refreshes while the program answers, for regions that `every` in places.mjs keeps waiting longer. NBM and
// HRRR have a new run every hour, so 3 hours helps where they reach: the lower 48 and southern Canada. Elsewhere every model
// takes 6 hours or more. The extra refreshes never ask the normal address, so a failure costs no more than today.
export const SOONER = Object.fromEntries(REGIONS.map(g => [g, g.abroad || ['alaska', 'bc-alaska'].includes(g.id) ? 6 : 3])
  .filter(([g, hours]) => hours < g.every).map(([g, hours]) => [g.id, hours]));

const FILES = 'https://openmeteo.s3.amazonaws.com/data/', HOUR = 3600e3;
// Two models that publish every 6 hours. If their files stop changing, the free hosting has stopped or is stuck.
const PULSE = ['ecmwf_ifs025', 'ncep_gfs013'], STALE = 15 * HOUR;

async function json(url, wait) {
  const r = await fetch(url, { headers: { 'User-Agent': 'storm-sense/1.0', Connection: 'close' }, signal: AbortSignal.timeout(wait) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
}

// How many hours ahead each model still reaches just before its next long run arrives, less a day. One that stops sooner is
// out of date. This reads the answer itself, so it also notices when a model's files move and the old ones stay online.
// Measured on 2026-12-27. Two models cover only part of North America, so they may be empty.
export const REACH = {
  ecmwf_ifs025: 315, ecmwf_aifs025_single: 315, gfs_global: 330, ncep_nbm_conus: 225, gfs_hrrr: 15, icon_global: 135, gem_global: 195,
  ukmo_global_deterministic_10km: 120, meteofrance_arpege_world: 55, jma_gsm: 200, cma_grapes_global: 80,
};
export function outdated(list, ids, now = Date.now()) {
  const ahead = (id, v) => Math.max(...list.map(x => {
    const h = x.hourly, last = (h[`${v}_${id}`] ?? h[v])?.findLastIndex(y => y != null) ?? -1;
    return last < 0 ? -Infinity : (Date.parse(h.time[last] + 'Z') - x.utc_offset_seconds * 1000 - now) / HOUR;
  }));
  return ids.filter(id => {
    const hours = Math.min(ahead(id, 'precipitation'), ahead(id, 'temperature_2m'));
    return hours < REACH[id] && !(NEAR.includes(id) && hours === -Infinity);
  });
}

// The program carries its own list of time zones, which misses that British Columbia and Alberta stopped changing their
// clocks in 2026. Its hours were one off there, so the clock is checked against Node's.
export const offset = (tz, now = Date.now()) => (wall(now, tz) - Math.floor(now / 60e3) * 60e3) / 1000;
// The same clock as a zone without a name, or null for part hours. The sign is backwards in these names: Etc/GMT+7 is 7 hours behind.
export const fixed = seconds => seconds % 3600 ? null : `Etc/GMT${seconds > 0 ? '-' : '+'}${Math.abs(seconds / 3600)}`;

export const program = (host = process.env.OPEN_METEO, log = console.log) => {
  let broken = !host, fresh;
  const check = () => fresh ??= Promise.all(PULSE.map(async m => {
    const age = Date.now() - (await json(`${FILES}${m}/static/meta.json`, 20000)).last_run_availability_time * 1000;
    if (!(age < STALE)) throw new Error(`the ${m} files are ${Math.round(age / HOUR)} hours old`);
  }));
  // The answer to one forecast request, or null when the normal address should be asked instead.
  const ask = async (region, query, places, ids) => {
    if (broken || !OWN.includes(region.id)) return null;
    try {
      const began = Date.now();
      await check();
      const get = async q => [await json(`${host}/v1/forecast?${q}`, 180000)].flat(); // the first request reads the most files
      const right = offset(region.tz), wrong = list => list.some(x => x.utc_offset_seconds !== right);
      let list = await get(query);
      if (wrong(list) && fixed(right)) {
        const q = new URLSearchParams(query);
        q.set('timezone', fixed(right));
        list = await get(q);
      }
      if (wrong(list)) throw new Error(`its clock is wrong for ${region.tz}`);
      if (list.length !== places) throw new Error(`${list.length} of ${places} places`);
      const old = outdated(list, ids);
      if (old.length) throw new Error(`missing or out of date: ${old.join(', ')}`);
      log(`${region.name}: ${ids.length} models from Open-Meteo's own program in ${((Date.now() - began) / 1000).toFixed(1)} s`);
      return list;
    } catch (e) {
      broken = true;
      log(`::warning::Open-Meteo's own program failed, so this refresh uses the normal address (${region.id}: ${e.message}${e.cause ? ', ' + e.cause.message : ''})`);
      return null;
    }
  };
  return Object.assign(ask, { works: () => !broken });
};
