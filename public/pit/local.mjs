// Measured rain and snow for a point that may have no station near it, read straight from the reader's browser.
// Each source is a daily map drawn from many gauges. It comes back shaped like one station at the point itself, so forcing.mjs
// needs nothing new: { id, name, credit, link, read, km, elev, days: { 'YYYY-MM-DD': { fall } } }, where fall is the running total in inches at the end of that local day.
// Every other point has only the weather model. Tests against hand-measured snow found nothing better there (README, Modeled snow pits).
const DAY = 864e5, iso = t => new Date(t).toISOString().slice(0, 10);
const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
// Running totals from [day, inches or null]. A missing day gets no total, so the weather model fills it and its amount never lands
// on another day. After a gap the total picks up again from the day before. When only one day is missing, that would make the missing
// day read as dry, so the day after it is left to the weather model too.
export function totals(rows) {
  const days = {}; let sum = 0, open = false;
  for (const [t, v] of rows) {
    if (v == null) { open = false; continue; }
    if (!open && !days[iso(t - 2 * DAY)]) days[iso(t - DAY)] = { fall: +sum.toFixed(3) };
    days[iso(t)] = { fall: +(sum += v).toFixed(3) }; open = true;
  }
  return days;
}
const SOURCES = [
  {
    id: 'prism', name: 'PRISM daily precipitation map', credit: 'PRISM Group, Oregon State University', link: 'https://prism.oregonstate.edu',
    box: [24, 49.4, -125, -66.5],
    async rows(lat, lon, elev, from, to) {
      // An entry holds the 24 hours that end about 5 AM that day, so nearly all of it belongs to the day before.
      const j = await get(`https://data.rcc-acis.org/GridData?loc=${lon.toFixed(4)},${lat.toFixed(4)}&grid=21&sdate=${iso(from + DAY)}&edate=${iso(to)}&elems=pcpn&meta=elev&output=json`);
      const cell = j.meta?.elev * .3048; if (!(cell > -500)) return [];
      // More falls higher up: 4% per 100 m above or below the height of the map's own 4 km cell.
      const up = Math.exp(.04 * Math.max(-10, Math.min(10, (elev - cell) / 100)));
      return j.data.map(([d, v]) => [Date.parse(d) - DAY, typeof v === 'number' && v >= 0 ? v * up : null]);
    },
  },
  {
    id: 'spartacus', name: 'SPARTACUS daily precipitation map', credit: 'GeoSphere Austria, CC BY 4.0', link: 'https://data.hub.geosphere.at/dataset/spartacus-v2-1d-1km',
    box: [46.3, 49.1, 9.5, 17.2],
    async rows(lat, lon, elev, from, to) { // A day runs from 7 AM to 7 AM the next day. Points outside Austria come back empty.
      const j = await get(`https://dataset.api.hub.geosphere.at/v1/timeseries/historical/spartacus-v2-1d-1km?parameters=RR&lat_lon=${lat.toFixed(4)},${lon.toFixed(4)}&start=${iso(from)}&end=${iso(to)}`);
      const v = j.features?.[0]?.properties.parameters.RR.data ?? []; return j.timestamps.map((t, i) => [Date.parse(t.slice(0, 10)), v[i] >= 0 && v[i] != null ? v[i] / 25.4 : null]);
    },
  },
];
export const covered = (lat, lon) => SOURCES.find(({ box: [s, n, w, e] }) => lat >= s && lat <= n && lon >= w && lon <= e)?.id ?? null;
// The map for this point, or null when none covers it, it does not answer, or it is missing more than a tenth of the season.
export async function local(lat, lon, elev, from, now = Date.now()) {
  const s = SOURCES.find(s => s.id === covered(lat, lon)); if (!s) return null;
  try {
    const rows = await s.rows(lat, lon, elev, from, now), have = rows.filter(r => r[1] != null).length;
    if (have < 5 || have < .9 * ((now - from) / DAY - 3)) return null;
    // PRISM's terms ask for its name, address and the day the data was read wherever it is used, so show credit, link and read together.
    return { id: s.id, name: s.name, credit: s.credit, link: s.link, read: iso(now), km: 0, elev, days: totals(rows) };
  } catch { return null; }
}
