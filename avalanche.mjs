// The avalanche danger for every US and European place that a service covers: public/data/avalanche.json. Runs on every refresh, because
// a new forecast comes out each morning or evening. It costs none of Open-Meteo's limit.
//   { made, zones: { zone id: forecast }, places: { place id: zone id } }
import { inside } from './engine.mjs';
import { europe } from './europe.mjs';
import './public/avalanche.js';

// `old` is the last file. When the US map does not answer, its last ratings stay until they expire, and Europe goes on.
export async function avalanche(regions, common, old = null) {
  const eu = await europe(regions, old), places = {}, zones = {}, map = await common.avalanche().catch(e => { if (!old) throw e; console.error(`US avalanche forecasts kept from last time: ${e.message}`); });
  if (!map) {
    for (const [id, z] of Object.entries(old.zones)) if (!z.eu) zones[id] = z;
    for (const [id, z] of Object.entries(old.places)) if (zones[z]) places[id] = z;
  } else for (const g of regions) if (!g.abroad && !g.id.startsWith('canada')) for (const r of g.resorts) {
    const f = map.features.find(f => inside(r, f.geometry));
    if (f) { places[r.id] = f.id; zones[f.id] = globalThis.Avalanche.zone(f); }
  }
  return { made: new Date().toISOString(), zones: { ...zones, ...eu.zones }, places: { ...places, ...eu.places } };
}
