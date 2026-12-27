// Forecasts from Open-Meteo's own program, which the refresh runs beside this code (forecast.yml). It reads the files
// Open-Meteo publishes free on Amazon, so it costs none of the daily limit. The answers match the normal address
// exactly (compared on 2026-12-27 with own-program-compare.mjs).
// Whenever anything looks wrong this gives up for the rest of the refresh, and build() asks the normal address as
// before. That costs no more than it did before the switch, as long as `every` in places.mjs still fits the limit.
import { NEAR } from './places.mjs';

// Regions that use the program. Everything else still asks the normal address.
export const OWN = ['tahoe'];

const FILES = 'https://openmeteo.s3.amazonaws.com/data/', HOUR = 3600e3;
// Two models that publish every 6 hours. If their files stop changing, the free hosting has stopped or is stuck.
const PULSE = ['ecmwf_ifs025', 'ncep_gfs013'], STALE = 15 * HOUR;

async function json(url, wait) {
  const r = await fetch(url, { headers: { 'User-Agent': 'storm-sense/1.0', Connection: 'close' }, signal: AbortSignal.timeout(wait) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
  return r.json();
}

// Models that should have values but have none. Two cover only part of North America, so they may be empty.
export const empty = (list, ids) => ids.filter(id => !NEAR.includes(id) && !list.some(x => (x.hourly[`precipitation_${id}`] ?? x.hourly.precipitation)?.some(v => v != null)));

export const program = (host = process.env.OPEN_METEO, log = console.log) => {
  let broken = !host, fresh;
  const check = () => fresh ??= Promise.all(PULSE.map(async m => {
    const age = Date.now() - (await json(`${FILES}${m}/static/meta.json`, 20000)).last_run_availability_time * 1000;
    if (!(age < STALE)) throw new Error(`the ${m} files are ${Math.round(age / HOUR)} hours old`);
  }));
  // The answer to one forecast request, or null when the normal address should be asked instead.
  return async (region, query, places, ids) => {
    if (broken || !OWN.includes(region.id)) return null;
    try {
      const began = Date.now();
      await check();
      const list = [await json(`${host}/v1/forecast?${query}`, 180000)].flat(); // the first request reads the most files
      if (list.length !== places) throw new Error(`${list.length} of ${places} places`);
      const none = empty(list, ids);
      if (none.length) throw new Error(`nothing for ${none.join(', ')}`);
      log(`${region.name}: ${ids.length} models from Open-Meteo's own program in ${((Date.now() - began) / 1000).toFixed(1)} s`);
      return list;
    } catch (e) {
      broken = true;
      log(`::warning::Open-Meteo's own program failed, so this refresh uses the normal address (${region.id}: ${e.message}${e.cause ? ', ' + e.cause.message : ''})`);
      return null;
    }
  };
};
