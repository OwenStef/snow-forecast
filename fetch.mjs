// Writes fresh forecasts to public/data/. A region whose models all fail keeps its old file.
// Regions outside the western US refresh less often (`every` in places.mjs) to stay inside the free limit,
// except while Open-Meteo's own program answers (`SOONER` in own.mjs).
// Usage: node fetch.mjs [region ...]. Naming regions fetches them whatever their age,
// and `new` fetches only regions with no forecast yet for one of their ski areas, or without their hourly file. With HISTORY=folder it also saves the station forecasts for grading.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { build, due, get, lacks, pool, shared, summary, REGIONS } from './engine.mjs';
import { WEST } from './places.mjs';
import { SOONER } from './own.mjs';
import { GAUGES } from './gauges.mjs';
import { avalanche } from './avalanche.mjs';
import { fell, keepEvening } from './fell.mjs';
import { saveForecast } from './grade.mjs';
import { saveSeason } from './season.mjs';
import { spotsFile } from './spots.mjs';
import { worldWarnings } from './world-warnings.mjs';
import './public/extras.js';
const want = process.argv.slice(2), onlyNew = want[0] === 'new', common = shared(), dir = new URL('./public/data/', import.meta.url);
await mkdir(dir, { recursive: true });
await writeFile(new URL('spots.json', dir), JSON.stringify(spotsFile(REGIONS)));
let failed = 0;
const track = process.env.HISTORY ? [] : null, others = process.env.HISTORY ? [] : null, evenings = {}; // others: stations outside the West
for (const g of REGIONS) {
  if (want.length && !onlyNew && !want.includes(g.id)) continue;
  const file = new URL(g.id + '.json', dir), old = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  const lost = !await access(new URL(`hours-${g.id}.json`, dir)).then(() => true, () => false); // its hourly file went missing
  if (onlyNew && !lacks(g, old) && !lost) continue;
  // An extra refresh runs only on Open-Meteo's own program. If that fails, the region waits for its normal turn.
  // Grading keeps using only the normal ones.
  const extra = !want.length && !due(g, old) && !lost;
  if (extra && !(SOONER[g.id] && common.program.works() && due(g, old, Date.now(), SOONER[g.id]))) { console.log(`${g.name}: still fresh`); continue; }
  try {
    const { hours, evening, ...d } = await build(g, { ...common, ownOnly: extra }, m => console.error(m), extra ? null : WEST.includes(g.id) ? track : GAUGES.some(x => x.region === g.id) ? others : null);
    if (extra && !common.program.works()) throw new Error("kept the last forecast, because Open-Meteo's own program failed");
    Object.assign(evenings, evening);
    // A forecast made with another scale, snow rule or weights is not a fair "before" for what changed.
    d.past = Extras.keepPast((old?.scale ?? 1) === d.scale && !!old?.thaw === !!d.thaw && !!old?.leans === d.leans ? old : null, d.made);
    for (const r of d.resorts) if (Extras.CHANCE[r.id]?.any.snow) r.wx.before = Extras.snowBefore(d, r.id);
    await writeFile(file, JSON.stringify(d));
    await writeFile(new URL(`hours-${g.id}.json`, dir), JSON.stringify(hours));
    console.log(`${g.name}: ${g.resorts.length} resorts, ${d.sources.filter(s => s.ok).length} of ${d.sources.length} sources`);
  } catch (e) { if (!extra) failed++; console.error(`${g.name}: ${e.message}`); }
  // The normal address allows 600 forecasts a minute. Open-Meteo's own program has no limit.
  if (!common.program.works()) await new Promise(r => setTimeout(r, g.resorts.length * 600));
}
// Alerts cannot wait for a region's next forecast, so every US region's are asked for on each run. It costs none of Open-Meteo's limit.
// When that fails the last ones stay, with the time they were checked.
for (const g of REGIONS.filter(g => !g.abroad && !g.id.startsWith('canada'))) {
  const file = new URL(g.id + '.json', dir), d = await readFile(file, 'utf8').then(JSON.parse).catch(() => null);
  if (!d || Date.now() - Date.parse(d.alertsAt) < 6e4) continue;
  // A place whose zone is not known yet, because its last refresh could not get it or is older than this.
  await pool(d.resorts.filter(r => !Extras.alertZones([r]).length), 4, r => get(`https://api.weather.gov/points/${r.lat},${r.lon}`)
    .then(({ properties: p }) => { r.zones = [p.forecastZone, p.county].filter(Boolean).map(u => u.split('/').pop()); }).catch(e => console.error(`${r.name}: no alert zone: ${e.message}`)));
  const zones = Extras.alertZones(d.resorts); if (!zones.length) continue;
  await get(Extras.alertsUrl(zones)).then(j => writeFile(file, JSON.stringify({ ...d, alerts: Extras.readAlerts(j), alertsAt: new Date().toISOString() }))).catch(e => console.error(`${g.name}: alerts kept from last time: ${e.message}`));
}
await worldWarnings(get).then(w => writeFile(new URL('warnings.json', dir), JSON.stringify(w))).catch(e => console.error(`World warnings kept from last time: ${e.message}`));
const lastDanger = await readFile(new URL('avalanche.json', dir), 'utf8').then(JSON.parse).catch(() => null);
await avalanche(REGIONS, common, lastDanger).then(a => writeFile(new URL('avalanche.json', dir), JSON.stringify(a))).catch(e => console.error(`Avalanche forecasts kept from last time: ${e.message}`));
for (const [folder, list] of [[process.env.HISTORY, track], [`${process.env.HISTORY}/gauges`, others]]) if (list?.length) await saveForecast(folder, list).catch(e => console.error(`Saving for grading: ${e.message}`));
// What the snow stations measured, beside the forecast made the evening before. It costs none of Open-Meteo's limit.
if (process.env.HISTORY) await keepEvening(process.env.HISTORY, evenings).catch(e => console.error(`Saving tomorrow's forecast: ${e.message}`));
await fell(REGIONS, common, process.env.HISTORY).then(all => Promise.all(Object.entries(all).map(([id, x]) => writeFile(new URL(`fell-${id}.json`, dir), JSON.stringify(x))))).catch(e => console.error(`Measured snow kept from last time: ${e.message}`));
await saveSeason(REGIONS, common, dir).then(l => console.log(`Season snowpack: ${l.length ? 'asked the stations for ' + l.join(', ') : 'still fresh'}`)).catch(e => console.error(`Season snowpack: ${e.message}`));
const index = await Promise.all(REGIONS.map(async g => summary(g, await readFile(new URL(g.id + '.json', dir), 'utf8').then(JSON.parse).catch(() => null))));
await writeFile(new URL('regions.json', dir), JSON.stringify(index));
await writeFile(new URL('names.json', dir), JSON.stringify(globalThis.Extras.NAMES)); // for names typed in the widgets
process.exitCode = failed ? 1 : 0;
