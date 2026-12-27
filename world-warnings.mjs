// Winter warnings from the rest of the world, for the map. The WMO's Severe Weather Information Centre collects what each
// country's weather service issues, but its answers can't be read by a web page, so each refresh saves them here.
// The map asks the US, Canada and Japan itself, so those are left out. Avalanche warnings stay on the avalanche pages.
const HOST = 'https://severeweather.wmo.int';
const WORDS = ['snow', 'blizz', 'winter', 'ice', 'icy', 'icing', 'freez', 'glaze', 'extreme cold', 'severe cold', 'cold wave', 'neige', 'verglas', 'nieve', 'nevad', 'ventisca', 'hielo', 'neve', 'ghiaccio', 'gelicidio', 'schnee', 'glatteis', 'glätte', 'snø', 'snö', 'sníh', 'śnieg', 'snijeg', 'sneg', 'zăpad', 'ninsoare', 'снег', 'сняг', 'гололед', 'metel', 'poledica'];
const WINTER = /snow|blizz|winter|\bic(e|y|ing)\b|freez|glaze|(extreme|severe) cold|cold wave|neige|verglas|\bnieve|nevad|ventisca|hielo|\bneve\b|ghiaccio|gelicidio|schnee|glatteis|glätte|snø|snö|sníh|śnieg|snijeg|\bsneg|zăpad|ninsoare|снег|сняг|гололед|metel|poledica/i;
export const isWinter = p => !/avalan|laviin|lawin|valang/i.test(p.event) && WINTER.test(p.event) && !/^(us|ca|jp)-/.test(p.capurl || '');

// Drops the points that change an outline by less than about a kilometer, so the file stays small on a phone.
export function thin(ring, far = .012) {
  const keep = new Uint8Array(ring.length), todo = [[0, ring.length - 1]]; keep[0] = keep[ring.length - 1] = 1;
  // An outline ends where it starts, so it is cut at its far side first
  let split = 0, most = 0; ring.forEach(([x, y], i) => { const d = (x - ring[0][0]) ** 2 + (y - ring[0][1]) ** 2; if (d > most) most = d, split = i; });
  if (split) { keep[split] = 1; todo[0] = [0, split]; todo.push([split, ring.length - 1]); }
  while (todo.length) {
    const [a, b] = todo.pop(), [ax, ay] = ring[a], dx = ring[b][0] - ax, dy = ring[b][1] - ay, len = Math.hypot(dx, dy) || 1; let at = 0, best = far;
    for (let i = a + 1; i < b; i++) { const d = Math.abs((ring[i][0] - ax) * dy - (ring[i][1] - ay) * dx) / len; if (d > best) best = d, at = i; }
    if (at) { keep[at] = 1; todo.push([a, at], [at, b]); }
  }
  return ring.filter((_, i) => keep[i]).map(p => p.slice(0, 2).map(n => +n.toFixed(2)));
}
const shape = g => {
  const polys = (g?.type === 'Polygon' ? [g.coordinates] : g?.type === 'MultiPolygon' ? g.coordinates : g?.type === 'GeometryCollection' ? g.geometries.flatMap(x => shape(x)?.coordinates ?? []) : []).map(p => p.map(r => thin(r)).filter(r => r.length > 3)).filter(p => p.length);
  return polys.length ? { type: 'MultiPolygon', coordinates: polys } : null;
};

// get answers with parsed JSON. now is given by the test.
export async function worldWarnings(get, now = Date.now()) {
  const filter = `row_type NOT IN ('POINT','BOUNDARY') AND marine IN ('0') AND (${WORDS.map(w => `event ILIKE '%${w}%'`).join(' OR ')})`;
  const [d, { sources }] = await Promise.all([
    get(`${HOST}/f/wfs?${new URLSearchParams({ request: 'GetFeature', version: '1.1.0', typeName: 'local_postgis:postgis_geojsons', outputFormat: 'json', cql_filter: filter })}`),
    get(`${HOST}/json/sources.json`),
  ]);
  if (!Array.isArray(d.features)) throw new Error('no list of warnings');
  const who = Object.fromEntries(sources.map(({ source: s }) => [s.sourceId, { name: (s.byLanguage.find(l => l.code === 'en') ?? s.byLanguage[0])?.name, link: s.metLink }])), seen = new Set, features = [];
  for (const { properties: p, geometry } of d.features) {
    if (!isWinter(p) || Date.parse(p.expires) < now) continue;
    const id = p.capurl.split('/')[0], g = shape(geometry); if (!g) continue;
    const same = [id, p.event, p.areadesc, p.onset, p.expires].join('|'); if (seen.has(same)) continue; seen.add(same); // one alert is listed once for each language
    features.push({ type: 'Feature', properties: { event: p.event, area: String(p.areadesc || '').slice(0, 160), level: p.s, from: p.onset, to: p.expires, who: who[id]?.name || id, link: /^https?:/.test(who[id]?.link) ? who[id].link : '' }, geometry: g });
  }
  return { checked: new Date(now).toISOString(), features };
}
