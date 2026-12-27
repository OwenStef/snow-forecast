// Writes fresh forecasts to public/data/. A region whose models all fail keeps its old file.
// Regions outside the western US refresh less often (`every` in places.mjs) to stay inside the free limit.
// Usage: node fetch.mjs [region ...]. Naming regions fetches them whatever their age,
// and `new` fetches only regions with no forecast yet for one of their ski areas, or without their hourly file. With HISTORY=folder it also saves the station forecasts for grading.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { build, due, lacks, shared, summary, REGIONS } from './engine.mjs';
import { WEST } from './places.mjs';
import { GAUGES } from './gauges.mjs';
import { avalanche } from './avalanche.mjs';
import { fell, keepEvening } from './fell.mjs';
import { saveForecast } from './grade.mjs';
import { spotsFile } from './spots.mjs';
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
  if (!want.length && !due(g, old) && !lost) { console.log(`${g.name}: still fresh`); continue; }
  try {
    const { hours, evening, ...d } = await build(g, common, m => console.error(m), WEST.includes(g.id) ? track : GAUGES.some(x => x.region === g.id) ? others : null);
    Object.assign(evenings, evening);
    d.past = Extras.keepPast((old?.scale ?? 1) === d.scale ? old : null, d.made);
    await writeFile(file, JSON.stringify(d));
    await writeFile(new URL(`hours-${g.id}.json`, dir), JSON.stringify(hours));
    console.log(`${g.name}: ${g.resorts.length} resorts, ${d.sources.filter(s => s.ok).length} of ${d.sources.length} sources`);
  } catch (e) { failed++; console.error(`${g.name}: ${e.message}`); }
  await new Promise(r => setTimeout(r, g.resorts.length * 600)); // Open-Meteo's free limit is 600 forecasts a minute
}
const lastDanger = await readFile(new URL('avalanche.json', dir), 'utf8').then(JSON.parse).catch(() => null);
await avalanche(REGIONS, common, lastDanger).then(a => writeFile(new URL('avalanche.json', dir), JSON.stringify(a))).catch(e => console.error(`Avalanche forecasts kept from last time: ${e.message}`));
for (const [folder, list] of [[process.env.HISTORY, track], [`${process.env.HISTORY}/gauges`, others]]) if (list?.length) await saveForecast(folder, list).catch(e => console.error(`Saving for grading: ${e.message}`));
// What the snow stations measured, beside the forecast made the evening before. It costs none of Open-Meteo's limit.
if (process.env.HISTORY) await keepEvening(process.env.HISTORY, evenings).catch(e => console.error(`Saving tomorrow's forecast: ${e.message}`));
await fell(REGIONS, common, process.env.HISTORY).then(all => Promise.all(Object.entries(all).map(([id, x]) => writeFile(new URL(`fell-${id}.json`, dir), JSON.stringify(x))))).catch(e => console.error(`Measured snow kept from last time: ${e.message}`));
const index = await Promise.all(REGIONS.map(async g => summary(g, await readFile(new URL(g.id + '.json', dir), 'utf8').then(JSON.parse).catch(() => null))));
await writeFile(new URL('regions.json', dir), JSON.stringify(index));
process.exitCode = failed ? 1 : 0;
