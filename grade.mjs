// Saves each day's station forecasts, then grades them against what SNOTEL stations measured, and outside the West against gauges.mjs.
// Usage: node grade.mjs HISTORY_FOLDER SCORES_FILE
//   forecasts/DAY.json  the last forecast made before DAY began, for DAY (lead 1) and the 6 days after it
//   observed/DAY.json   { station: [water that fell, gain in snow water] }, inches, midnight to midnight standard time
//   gauges/             the same two folders for the East, Midwest and British Columbia. Both lists there also have new snow, third, and
//                       a day there runs from one reading to the next and is named after the date it begins on
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { measured } from './gauges.mjs';
const DAY = 864e5, AWDB = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data', RECENT = 30, STORM = 0.5;
const read = f => readFile(f, 'utf8').then(JSON.parse), plus = (day, n) => new Date(Date.parse(day) + n * DAY).toISOString().slice(0, 10);

// Later refreshes on the same day replace the file, so a skipped refresh costs nothing.
export async function saveForecast(dir, track, made = new Date().toISOString()) {
  await mkdir(`${dir}/forecasts`, { recursive: true });
  for (const day of new Set(track.map(t => t.day))) {
    const file = `${dir}/forecasts/${day}.json`, old = await read(file).catch(() => ({ stations: {} })), stations = { ...old.stations };
    for (const { station, day: d, ...rest } of track) if (d === day) stations[station] = rest;
    await writeFile(file, JSON.stringify({ day, made, stations }));
  }
}

// A daily value is the reading at the END of its date, so a day's total is its value minus the day before's.
export function gains(data) {
  const out = {};
  for (const s of data) for (const [k, code] of [[0, 'PREC'], [1, 'WTEQ']]) {
    const v = Object.fromEntries((s.data.find(d => d.stationElement.elementCode === code)?.values ?? []).map(x => [x.date.slice(0, 10), x.value]));
    for (const [day, x] of Object.entries(v)) {
      const before = v[plus(day, -1)];
      if (x == null || before == null) continue;
      const g = +(x - before).toFixed(2);
      if (g < -0.4 && k === 0 || g > 10) continue; // a reset or a bad reading
      ((out[day] ??= {})[s.stationTriplet] ??= [null, null])[k] = Math.max(0, g);
    }
  }
  return out;
}

const blank = () => ({ n: 0, obs: 0, fc: 0, miss: 0, stormObs: 0, stormFc: 0, stormMiss: 0 });
// Totals for the app's average, an equal average and each model, by lead day, over the station days where all of them can be compared.
// k = which measurement: 0 water, 1 gain in snow water, 2 new snow. big = inches that make a storm day. only = which stations count.
export function score(forecasts, observed, days, k = 0, big = STORM, only = () => true) {
  const out = {}, stations = new Set(), used = new Set();
  const add = (name, lead, f, y, storm) => {
    const s = (out[name] ??= Array.from({ length: 7 }, blank))[lead], miss = Math.abs(f - y);
    s.n++; s.obs += y; s.fc += f; s.miss += miss;
    if (storm) { s.stormObs += y; s.stormFc += f; s.stormMiss += miss; }
  };
  for (const f of forecasts) for (let lead = 0; lead < 7; lead++) {
    const day = plus(f.day, lead);
    if (!days.has(day) || !observed[day]) continue;
    for (const [id, t] of Object.entries(f.stations)) {
      if (!only(id)) continue;
      const y = observed[day][id]?.[k], app = t.app[lead], models = Object.entries(t.models).filter(([, m]) => m[lead]);
      if (y == null || !app || !models.length) continue;
      const equal = models.reduce((a, [, m]) => a + m[lead][k], 0) / models.length, storm = y >= big || equal >= big;
      add('app', lead, app[k], y, storm); add('equal', lead, equal, y, storm);
      for (const [m, x] of models) add(m, lead, x[lead][k], y, storm);
      stations.add(id); if (!lead) used.add(day);
    }
  }
  for (const s of Object.values(out).flat()) for (const k in s) s[k] = +s[k].toFixed(2);
  return { days: used.size, stations: stations.size, ...out };
}

const names = async folder => (await readdir(folder).catch(() => [])).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort();
async function keep(dir, found) {
  await mkdir(`${dir}/observed`, { recursive: true });
  for (const [day, v] of Object.entries(found)) {
    const f = `${dir}/observed/${day}.json`;
    await writeFile(f, JSON.stringify({ ...await read(f).catch(() => ({})), ...v }));
  }
}
const kept = async dir => Object.fromEntries(await Promise.all((await names(`${dir}/observed`)).map(async f => [f.slice(0, 10), await read(`${dir}/observed/${f}`)])));

// The East, Midwest and British Columbia, once a day. Looks back three weeks, because NOAA's archive runs about 6 days behind.
export async function gradeGauges(dir, old, now = Date.now(), get = measured) {
  if (now - Date.parse(old?.made) < 20 * 36e5) return old;
  const forecasts = await Promise.all((await names(`${dir}/forecasts`)).map(f => read(`${dir}/forecasts/${f}`)));
  if (!forecasts.length) return old ?? null;
  const to = new Date(now - 2 * DAY).toISOString().slice(0, 10), back = plus(to, -21), from = back > forecasts[0].day ? back : forecasts[0].day;
  if (from <= to) await keep(dir, await get(from, to));
  const observed = await kept(dir), us = id => id.startsWith('US'), bc = id => !us(id);
  const part = (only, k, big) => {
    const all = Object.keys(observed).filter(d => Object.entries(observed[d]).some(([id, v]) => only(id) && v[k] != null));
    return { recent: score(forecasts, observed, new Set(all.slice(-RECENT)), k, big, only), season: score(forecasts, observed, new Set(all), k, big, only) };
  };
  return { made: new Date(now).toISOString(), east: { water: part(us, 0, STORM), snow: part(us, 2, 4) }, bc: { water: part(bc, 1, STORM) } };
}

export async function grade(dir, file, now = Date.now()) {
  const forecasts = await Promise.all((await names(`${dir}/forecasts`)).map(f => read(`${dir}/forecasts/${f}`)));
  if (!forecasts.length) return null;
  // Look back a week each time, because stations report late and corrections arrive.
  const yesterday = new Date(now - 8 * 36e5 - DAY).toISOString().slice(0, 10), week = plus(yesterday, -6), from = week > forecasts[0].day ? week : forecasts[0].day;
  const ids = [...new Set(forecasts.slice(-14).flatMap(f => Object.keys(f.stations)))];
  if (from <= yesterday) {
    const data = [];
    for (let i = 0; i < ids.length; i += 40) {
      const q = new URLSearchParams({ stationTriplets: ids.slice(i, i + 40).join(), elements: 'PREC,WTEQ', duration: 'DAILY', beginDate: plus(from, -1), endDate: yesterday });
      const r = await fetch(`${AWDB}?${q}`, { signal: AbortSignal.timeout(60000) });
      if (!r.ok) throw new Error(`SNOTEL HTTP ${r.status}`);
      data.push(...await r.json());
    }
    await keep(dir, gains(data));
  }
  const observed = await kept(dir), before = (await read(file).catch(() => null))?.gauges;
  const all = Object.keys(observed), out = { made: new Date(now).toISOString(), recent: score(forecasts, observed, new Set(all.slice(-RECENT))), season: score(forecasts, observed, new Set(all)) };
  out.gauges = await gradeGauges(`${dir}/gauges`, before, now).catch(e => { console.error(`Grading outside the West: ${e.message}`); return before; }) ?? undefined;
  await writeFile(file, JSON.stringify(out));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [dir, file] = process.argv.slice(2), r = await grade(dir, file);
  console.log(r ? `Graded ${r.recent.days} days at ${r.recent.stations} stations, and ${r.gauges?.east.water.recent.days ?? 0} days in the East` : 'Nothing saved to grade yet');
}
