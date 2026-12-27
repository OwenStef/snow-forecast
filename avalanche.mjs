// The avalanche forecast for every US place on the site: public/data/avalanche.json. Runs on every refresh, because
// a new forecast comes out each morning or evening. It costs none of Open-Meteo's limit.
//   { made, zones: { zone id: forecast }, places: { place id: zone id } }
import { get, inside, pool } from './engine.mjs';
import './public/avalanche.js';
const A = globalThis.Avalanche;

export async function avalanche(regions, common, log = () => {}) {
  const map = await common.avalanche(), places = {}, used = new Map(), zones = {};
  for (const g of regions) if (!g.abroad && !g.id.startsWith('canada')) for (const r of g.resorts) {
    const f = map.features.find(f => inside(r, f.geometry));
    if (f) { places[r.id] = f.id; used.set(f.id, f); }
  }
  await pool([...used.values()], 4, async f => {
    const p = f.properties;
    const product = p.danger === 'no rating' ? null : await get(A.productUrl(p.center_id, f.id)).catch(e => { log(`Avalanche details, ${p.name}: ${e.message}`); return null; });
    zones[f.id] = A.zone(f, product);
  });
  return { made: new Date().toISOString(), zones, places };
}
