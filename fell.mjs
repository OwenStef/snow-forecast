// What actually fell: public/data/fell-REGION.json, for every place with a SNOTEL station nearby. Runs on every refresh.
// Each evening's forecast for the next day is kept in the history branch, in hourly/DAY.json (DAY is the station's own day),
// so that the forecast shown beside a measurement is one that was made before the snow fell.
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { around, get, miles, nearest, pool } from './engine.mjs';
import './public/fell.js';
const HOUR = 36e5, F = globalThis.Fell;
export const HOURS = 24 * 8 + 12; // 7 days back from a reading that can itself be 12 hours old
const AHEAD = 30;                 // hours of forecast past now, for a page that asks the station itself hours later
const read = f => readFile(f, 'utf8').then(JSON.parse);

// Later refreshes before the day begins replace the forecast, so the last one made the evening before is the one that stays.
export async function keepEvening(dir, places) {
  await mkdir(`${dir}/hourly`, { recursive: true });
  const days = {};
  for (const [id, p] of Object.entries(places)) (days[p.from.slice(0, 10)] ??= {})[id] = p;
  for (const [day, list] of Object.entries(days)) {
    const file = `${dir}/hourly/${day}.json`, old = await read(file).catch(() => ({ places: {} }));
    await writeFile(file, JSON.stringify({ day, places: { ...old.places, ...list } }));
  }
}

export async function fell(regions, common, dir, now = Date.now()) {
  const from = now - now % HOUR - (HOURS - 1) * HOUR, all = await common.stations(), out = {}, used = new Map();
  for (const g of regions) {
    if (g.abroad || g.id.startsWith('canada') || g.id === 'bc-new-england') continue; // no SNOTEL there
    const places = {};
    for (const r of g.resorts) {
      const near = g.touring ? around(r, all) : [nearest(r, all)].filter(Boolean);
      if (!near.length) continue;
      for (const s of near) used.set(s.stationTriplet, s);
      const blank = () => Array(HOURS + AHEAD).fill(null);
      places[r.id] = { station: near[0].stationTriplet, miles: Math.round(miles(r, near[0])), near: near.map(s => ({ id: s.stationTriplet, miles: Math.round(miles(r, s)) })), snow: blank(), water: blank(), gust: blank() };
    }
    if (Object.keys(places).length) out[g.id] = { made: new Date(now).toISOString(), from: new Date(from).toISOString(), hours: HOURS, places, stations: {} };
  }
  const ids = [...used.keys()], found = {}, groups = Array.from({ length: Math.ceil(ids.length / 40) }, (_, i) => ids.slice(i * 40, i * 40 + 40));
  await pool(groups, 2, async group => { for (const s of await get(F.address(group, from, now))) found[s.stationTriplet] = s.data; });
  // Files are named after the UTC date each station day begins on.
  const names = dir ? (await readdir(`${dir}/hourly`).catch(() => [])).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f) && Date.parse(f.slice(0, 10)) > from - 48 * HOUR) : [];
  const saved = await Promise.all(names.map(f => read(`${dir}/hourly/${f}`)));
  for (const file of Object.values(out)) {
    for (const [id, p] of Object.entries(file.places)) {
      for (const { id: s } of p.near) if (found[s] && !file.stations[s]) { const m = used.get(s); file.stations[s] = { name: m.name, elevation: m.elevation, zone: m.dataTimeZone ?? -8, ...F.series(found[s], m.dataTimeZone ?? -8, from, HOURS) }; }
      for (const day of saved) {
        const e = day.places[id], at = e && (Date.parse(e.from) - from) / HOUR;
        if (e?.station !== p.station) continue; // worked out for another height
        for (const k of ['snow', 'water', 'gust']) e[k].forEach((v, i) => { if (at + i >= 0 && at + i < HOURS + AHEAD) p[k][at + i] = v; });
      }
    }
  }
  return out;
}
