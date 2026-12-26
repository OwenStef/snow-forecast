// Storm odds for the western regions, from every run of two ensemble models: public/data/odds-REGION.json.
// Costs far more of Open-Meteo's free limit than a forecast, so it runs once a day; younger files are left alone.
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { dayZero, toBlocks, wall } from './engine.mjs';
import { REGIONS, WEST } from './places.mjs';

const MODELS = ['ecmwf_ifs025', 'gfs025'], DAYS = 10, MAX_AGE = 20 * 36e5, M = 0.3048, LAPSE = 0.0065;

// Areas in the same quarter-degree square get the same forecast, so each square is asked for once.
export function squares(resorts) {
  const out = new Map();
  for (const r of resorts) {
    const key = `${Math.round(r.lat * 4)},${Math.round(r.lon * 4)}`;
    if (!out.has(key)) out.set(key, []);
    out.get(key).push(r);
  }
  return [...out.values()].map(list => ({ list, lat: list[0].lat, lon: list[0].lon, feet: Math.round(list.reduce((a, r) => a + r.mid, 0) / list.length) }));
}
// Runs are named precipitation, precipitation_member01 and so on, with a model suffix.
export const runNames = hourly => Object.keys(hourly).filter(k => k.startsWith('precipitation')).map(k => k.slice('precipitation'.length));

// One area's daily snow in tenths of an inch, for every run, at base, mid and summit.
export function areaRuns(hourly, area, feet, start, nowWall) {
  const out = { base: [], mid: [], summit: [] };
  for (const s of runNames(hourly)) {
    const temp = hourly['temperature_2m' + s];
    if (!temp) continue;
    const h = { time: hourly.time, precipitation: hourly['precipitation' + s], temperature_2m: temp.map(c => c == null ? null : c - (area.mid - feet) * M * LAPSE) };
    const b = toBlocks(h, area, start, nowWall);
    for (const e in out) out[e].push(Array.from({ length: DAYS }, (_, i) => {
      const v = [b.snow[e][i * 2], b.snow[e][i * 2 + 1]];
      return v[1] == null || (v[0] == null && i) ? null : Math.round(((v[0] || 0) + v[1]) * 10);
    }));
  }
  return out;
}

async function main() {
  const dir = new URL('./public/data/', import.meta.url);
  for (const region of REGIONS.filter(g => WEST.includes(g.id))) {
    const file = new URL(`odds-${region.id}.json`, dir);
    const old = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
    if (old && Date.now() - Date.parse(old.made) < MAX_AGE) continue;
    const cells = squares(region.resorts), now = Date.now(), start = dayZero(now, region.tz), nowWall = wall(now, region.tz);
    try {
      const q = new URLSearchParams({
        latitude: cells.map(c => c.lat).join(), longitude: cells.map(c => c.lon).join(), elevation: cells.map(c => Math.round(c.feet * M)).join(),
        hourly: 'temperature_2m,precipitation', models: MODELS.join(), timezone: region.tz, forecast_days: String(DAYS + 1),
      });
      const url = 'https://ensemble-api.open-meteo.com/v1/ensemble?' + q, ask = () => fetch(url, { signal: AbortSignal.timeout(90000) });
      // The connection drops now and then, so a failed one is tried once more.
      const r = await ask().catch(() => new Promise(s => setTimeout(s, 10000)).then(ask));
      if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
      const j = [await r.json()].flat(), areas = {};
      cells.forEach((c, i) => { for (const a of c.list) areas[a.id] = areaRuns(j[i].hourly, a, c.feet, start, nowWall); });
      const count = Object.values(areas)[0].mid.length;
      if (count < 20) throw new Error(`only ${count} runs came back`);
      await writeFile(file, JSON.stringify({ made: new Date(now).toISOString(), start: new Date(start).toISOString().slice(0, 10), runs: count, areas }));
      console.log(`${region.name}: odds from ${count} runs at ${cells.length} places`);
      // The free limit is 600 calls a minute, and each run of each variable counts a tenth of a call per place.
      await new Promise(s => setTimeout(s, cells.length * count * 2 / 10 / 500 * 60e3));
    } catch (e) { console.error(`${region.name}: no new odds: ${e.message}`); }
  }
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
