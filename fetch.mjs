// Writes fresh forecasts to public/data/. A region whose models all fail keeps its old file.
// Usage: node fetch.mjs [region ...]
import { mkdir, writeFile } from 'node:fs/promises';
import { build, shared, REGIONS } from './engine.mjs';
const want = process.argv.slice(2), common = shared(), dir = new URL('./public/data/', import.meta.url);
await mkdir(dir, { recursive: true });
let failed = 0;
for (const g of REGIONS) {
  if (want.length && !want.includes(g.id)) continue;
  try {
    const d = await build(g, common, m => console.error(m));
    await writeFile(new URL(g.id + '.json', dir), JSON.stringify(d));
    console.log(`${g.name}: ${g.resorts.length} resorts, ${d.sources.filter(s => s.ok).length} of ${d.sources.length} sources`);
  } catch (e) { failed++; console.error(`${g.name}: ${e.message}`); }
  await new Promise(r => setTimeout(r, 10000)); // stay under Open-Meteo's free limit per minute
}
await writeFile(new URL('regions.json', dir), JSON.stringify(REGIONS.map(g => ({ id: g.id, name: g.name, resorts: g.resorts.map(r => ({ id: r.id, name: r.name })) }))));
process.exitCode = failed ? 1 : 0;
