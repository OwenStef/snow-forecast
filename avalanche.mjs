// The avalanche danger for every US place on the site: public/data/avalanche.json. Runs on every refresh, because
// a new forecast comes out each morning or evening. It costs none of Open-Meteo's limit.
//   { made, zones: { zone id: forecast }, places: { place id: zone id } }
import { inside } from './engine.mjs';
import './public/avalanche.js';

export async function avalanche(regions, common) {
  const map = await common.avalanche(), places = {}, zones = {};
  for (const g of regions) if (!g.abroad && !g.id.startsWith('canada')) for (const r of g.resorts) {
    const f = map.features.find(f => inside(r, f.geometry));
    if (f) { places[r.id] = f.id; zones[f.id] = globalThis.Avalanche.zone(f); }
  }
  return { made: new Date().toISOString(), zones, places };
}
