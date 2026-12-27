// This winter's snowpack beside last winter and the normal: public/data/season-REGION.json, for every ski area with a SNOTEL station nearby.
// One request returns both winters and the median for each date. It costs none of Open-Meteo's limit.
import { readFile, writeFile } from 'node:fs/promises';
import { get, miles, nearest, pool } from './engine.mjs';
import './public/season.js';
const HOUR = 36e5, S = globalThis.Season, API = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?';
const LIVE = 'https://owenstef.github.io/snow-forecast/data/'; // a refresh starts without these files, so it takes back the ones online
const AGE = 10; // hours before the stations are asked again. They add one reading a day.

// Which station each ski area uses: the same one as the rest of its page.
export function places(g, all) {
  return Object.fromEntries(g.resorts.map(r => [r, nearest(r, all)]).filter(x => x[1]).map(([r, s]) => [r.id, { station: s.stationTriplet, miles: Math.round(miles(r, s)) }]));
}
export async function season(regions, stations, now = Date.now()) {
  const today = new Date(now - 8 * HOUR).toISOString().slice(0, 10), winter = S.winterOf(today), byId = new Map(stations.map(s => [s.stationTriplet, s])), out = {};
  for (const g of regions) {
    const p = places(g, stations);
    if (Object.keys(p).length) out[g.id] = { made: new Date(now).toISOString(), winter, places: p, stations: {} };
  }
  const ids = [...new Set(Object.values(out).flatMap(f => Object.values(f.places).map(p => p.station)))], found = {};
  await pool(Array.from({ length: Math.ceil(ids.length / 40) }, (_, i) => ids.slice(i * 40, i * 40 + 40)), 2, async group => {
    const q = new URLSearchParams({ stationTriplets: group.join(), elements: 'WTEQ', duration: 'DAILY', beginDate: `${winter - 1}-10-01`, endDate: today, centralTendencyType: 'MEDIAN' });
    for (const s of await get(API + q)) found[s.stationTriplet] = S.lists(s.data[0]?.values ?? [], winter);
  });
  for (const f of Object.values(out)) for (const { station: id } of Object.values(f.places)) if (found[id]) f.stations[id] = { name: byId.get(id).name, elevation: byId.get(id).elevation, ...found[id] };
  return out;
}
const parse = async f => JSON.parse(await f);
// Writes the files. Those already online are used again while they are new enough, and when the stations cannot be reached.
export async function saveSeason(regions, common, dir, { now = Date.now(), live = u => fetch(u, { signal: AbortSignal.timeout(20e3) }).then(r => { if (!r.ok) throw Error(r.status); return r.text(); }) } = {}) {
  const all = await common.stations(), mine = regions.filter(g => !g.abroad && !g.touring && Object.keys(places(g, all)).length), file = g => new URL(`season-${g.id}.json`, dir), old = {};
  await pool(mine, 3, async g => { old[g.id] = await parse(readFile(file(g), 'utf8')).catch(() => parse(live(`${LIVE}season-${g.id}.json`))).catch(() => null); });
  const due = mine.filter(g => { const o = old[g.id]; return !o || now - Date.parse(o.made) > AGE * HOUR || g.resorts.some(r => (places({ resorts: [r] }, all)[r.id]?.station) !== o.places[r.id]?.station); });
  const made = due.length ? await season(due, all, now).catch(e => { console.error(`Season snowpack kept from last time: ${e.message}`); return {}; }) : {};
  for (const g of mine) { const f = made[g.id] ?? old[g.id]; if (f) await writeFile(file(g), JSON.stringify(f)); }
  return due.map(g => g.id);
}
